package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.dto.ReservationResult;
import com.serviceforge.dto.ReserveItemRequest;
import com.serviceforge.dto.ReserveRequest;
import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import com.serviceforge.model.Part;
import com.serviceforge.model.PartReservation;
import com.serviceforge.model.ReservationStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Parts stock and reservation (Features 2 and 3).
 * Available = on hand minus quantities of HELD/CONFIRMED reservations whose job is not CANCELLED. On-hand stock is
 * never decremented. Check, reserve and idempotency bookkeeping all run under the one {@code lock}.
 * Error mapping (same convention as JobController): IllegalArgumentException -> 404, IllegalStateException -> 409,
 * InvalidBookingException -> 400, CriticUnavailableException -> 503.
 * No code in this class (or the critic) may read a reservation's notes: notes are stored text, never a rule input.
 */
@Service
public class PartService {

    private final MockDataStore dataStore;
    private final ReservationCritic critic;
    private final List<PartReservation> reservations = new ArrayList<>();
    private long nextReservationId = 1;
    private final Object lock = new Object();
    /** requestId -> remembered successful job-scoped reserve (Feature 2, D13). Guarded by lock. */
    private final Map<String, RememberedRequest> remembered = new HashMap<>();

    private record RememberedRequest(String fingerprint, ReservationResult result) {
    }

    /** Used by existing tests: default backend critic. */
    public PartService(MockDataStore dataStore) {
        this(dataStore, new DefaultReservationCritic(dataStore));
    }

    @Autowired
    public PartService(MockDataStore dataStore, ReservationCritic critic) {
        this.dataStore = dataStore;
        this.critic = critic;
    }

    /** One row per part: id, sku, name, quantityOnHand, stock (same value), available. */
    public List<Map<String, Object>> listParts() {
        synchronized (lock) {
            return dataStore.getAllParts().stream().map(this::row).collect(Collectors.toList());
        }
    }

    /**
     * Feature 4: parts whose available quantity is at or below threshold, lowest available first, ties by part id.
     * Read-only snapshot under the lock; rows come from row(), so availableOf stays the only availability calculation.
     * A negative threshold is rejected with InvalidBookingException (400).
     */
    public List<Map<String, Object>> listLowStock(int threshold) {
        if (threshold < 0) {
            throw new InvalidBookingException("threshold must be a whole number of 0 or more");
        }
        synchronized (lock) {
            return dataStore.getAllParts().stream()
                    .map(this::row)
                    .filter(m -> ((Integer) m.get("available")) <= threshold)
                    .sorted(Comparator
                            .comparing((Map<String, Object> m) -> (Integer) m.get("available"))
                            .thenComparing(m -> (Long) m.get("id")))
                    .collect(Collectors.toList());
        }
    }

    public Map<String, Object> getPart(String sku) {
        synchronized (lock) {
            return row(findPart(sku));
        }
    }

    /** Sku route reserve (D17/D18), no R14 check. See the overload for the HTTP route's behaviour. */
    public PartReservation reserve(String sku, Long jobId, Integer quantity) {
        return reserve(sku, jobId, quantity, false);
    }

    /**
     * Single-part reserve for the sku route. Server fills user "api" and a generated requestId (no idempotency here).
     * When enforceOneActivePerJobPart is true, a job that already holds an active reservation for the same sku gets
     * 409 (R14/R35); the plain overload skips it so direct service callers (Feature 3 race tests) can stack holds.
     */
    public PartReservation reserve(String sku, Long jobId, Integer quantity, boolean enforceOneActivePerJobPart) {
        if (jobId == null) {
            throw new InvalidBookingException("jobId is required");
        }
        if (quantity == null || quantity < 1) {
            throw new InvalidBookingException("quantity must be at least 1");
        }
        synchronized (lock) {
            Part part = findPart(sku);
            Job job = dataStore.findJob(jobId)
                    .orElseThrow(() -> new IllegalArgumentException("No job with id " + jobId));
            if (job.getStatus() != JobStatus.SCHEDULED) {
                throw new IllegalStateException("Job " + jobId + " is " + job.getStatus()
                        + "; only SCHEDULED jobs can reserve parts");
            }
            if (enforceOneActivePerJobPart && hasActiveHold(jobId, part)) {
                throw new IllegalStateException("Job " + jobId + " already has an active reservation for " + sku);
            }
            int available = availableOf(part);
            if (quantity > available) {
                throw new IllegalStateException("insufficient stock for " + sku + ": requested "
                        + quantity + ", available " + available);
            }
            PartReservation reservation = new PartReservation(nextReservationId++, sku, jobId, quantity,
                    part.getId(), "api", null, UUID.randomUUID().toString());
            reservations.add(reservation);
            return reservation;
        }
    }

    /** Feature 3 DELETE: removes a reservation row entirely (whole quantity). Unknown id -> 404. */
    public PartReservation release(Long id) {
        synchronized (lock) {
            for (java.util.Iterator<PartReservation> it = reservations.iterator(); it.hasNext(); ) {
                PartReservation r = it.next();
                if (r.getId().equals(id)) {
                    it.remove();
                    return r;
                }
            }
            throw new IllegalArgumentException("No reservation with id " + id);
        }
    }

    /** Active (HELD/CONFIRMED) reservations in creation order, optionally filtered by sku and/or jobId. Unknown sku -> 404. */
    public List<PartReservation> listReservations(String sku, Long jobId) {
        synchronized (lock) {
            if (sku != null) {
                findPart(sku);
            }
            return reservations.stream()
                    .filter(r -> r.getStatus().isActive())
                    .filter(r -> sku == null || r.getSku().equals(sku))
                    .filter(r -> jobId == null || r.getJobId().equals(jobId))
                    .collect(Collectors.toList());
        }
    }

    // ---- Feature 2: job-scoped reserve, confirm, release status change -----------------------------------------

    /**
     * Job-scoped, multi-part, all-or-nothing reserve with requestId idempotency. Order: shape (400), requestId replay,
     * job (404), parts (404), job SCHEDULED (409), one active hold per job+part (409), stock (409).
     * All of it after validation runs under the single lock, so check + reserve + remember is atomic.
     */
    public ReservationResult reserveForJob(Long jobId, ReserveRequest req) {
        validate(req);
        String fingerprint = fingerprint(jobId, req.getItems());
        synchronized (lock) {
            RememberedRequest prior = remembered.get(req.getRequestId());
            if (prior != null) {
                if (prior.fingerprint().equals(fingerprint)) {
                    return prior.result();
                }
                throw new IllegalStateException("requestId '" + req.getRequestId()
                        + "' was already used for a different request");
            }
            Job job = dataStore.findJob(jobId)
                    .orElseThrow(() -> new IllegalArgumentException("No job with id " + jobId));
            Map<ReserveItemRequest, Part> resolved = new LinkedHashMap<>();
            for (ReserveItemRequest item : req.getItems()) {
                resolved.put(item, dataStore.findPart(item.getPartId()).orElseThrow(
                        () -> new IllegalArgumentException("No part with id " + item.getPartId())));
            }
            if (job.getStatus() != JobStatus.SCHEDULED) {
                throw new IllegalStateException("Job " + jobId + " is " + job.getStatus()
                        + "; only SCHEDULED jobs can reserve parts");
            }
            for (Part part : resolved.values()) {
                if (hasActiveHold(jobId, part)) {
                    throw new IllegalStateException("Job " + jobId + " already has an active reservation for "
                            + part.getName());
                }
            }
            for (Map.Entry<ReserveItemRequest, Part> e : resolved.entrySet()) {
                int available = availableOf(e.getValue());
                int requested = e.getKey().getQuantity();
                if (available <= 0) {
                    throw new IllegalStateException("Part unavailable: " + e.getValue().getName()
                            + " has no available stock (requested " + requested + ")");
                }
                if (requested > available) {
                    throw new IllegalStateException("insufficient stock for " + e.getValue().getName()
                            + ": requested " + requested + ", available " + available);
                }
            }
            // One row per part, all sharing requestId. notes is copied as plain text only.
            List<PartReservation> rows = new ArrayList<>();
            for (Map.Entry<ReserveItemRequest, Part> e : resolved.entrySet()) {
                rows.add(new PartReservation(nextReservationId++, e.getValue().getSku(), jobId,
                        e.getKey().getQuantity(), e.getValue().getId(), req.getUser().trim(), req.getNotes(),
                        req.getRequestId()));
            }
            reservations.addAll(rows);
            PartReservation first = rows.get(0);
            ReservationResult result = new ReservationResult(req.getRequestId(), jobId, first.getUser(),
                    first.getNotes(), first.getCreatedAt(), rows);
            remembered.put(req.getRequestId(), new RememberedRequest(fingerprint, result));
            return result;
        }
    }

    /**
     * HELD -> CONFIRMED when the critic approves; HELD -> REJECTED (stock freed) when it rejects. If the critic
     * throws, the reservation stays HELD and CriticUnavailableException (503) is raised. Other statuses -> 409.
     */
    public PartReservation confirm(Long id) {
        synchronized (lock) {
            PartReservation r = findReservation(id);
            if (r.getStatus() != ReservationStatus.HELD) {
                throw new IllegalStateException("Reservation " + id + " is " + r.getStatus()
                        + "; only HELD reservations can be confirmed");
            }
            Part part = findPart(r.getSku());
            CriticVerdict verdict;
            try {
                verdict = critic.review(r, availableOf(part));
            } catch (RuntimeException e) {
                throw new CriticUnavailableException("Reservation critic unavailable; reservation " + id
                        + " stays HELD, retry or release it", e);
            }
            if (verdict.approved()) {
                r.setStatus(ReservationStatus.CONFIRMED);
            } else {
                r.setStatus(ReservationStatus.REJECTED);
                r.setDecisionReason("Rejected by reservation critic: " + verdict.reason());
            }
            return r;
        }
    }

    /** HELD or CONFIRMED -> RELEASED. Already RELEASED (or REJECTED) is returned unchanged, so repeats are safe. */
    public PartReservation releaseHold(Long id) {
        synchronized (lock) {
            PartReservation r = findReservation(id);
            if (r.getStatus().isActive()) {
                r.setStatus(ReservationStatus.RELEASED);
            }
            return r;
        }
    }

    private PartReservation findReservation(Long id) {
        return reservations.stream().filter(r -> r.getId().equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("No reservation with id " + id));
    }

    private boolean hasActiveHold(Long jobId, Part part) {
        return reservations.stream().anyMatch(r -> r.getJobId().equals(jobId)
                && r.getSku().equals(part.getSku()) && r.getStatus().isActive());
    }

    /** Upper bound for requestId and user: both are stored (requestId forever) and echoed in messages. */
    static final int MAX_ID_TEXT_LENGTH = 100;

    private void validate(ReserveRequest req) {
        if (req == null) {
            throw new InvalidBookingException("request body is required");
        }
        if (req.getRequestId() == null || req.getRequestId().isBlank()) {
            throw new InvalidBookingException("requestId is required");
        }
        if (req.getRequestId().length() > MAX_ID_TEXT_LENGTH) {
            throw new InvalidBookingException("requestId must be at most " + MAX_ID_TEXT_LENGTH + " characters");
        }
        if (req.getUser() == null || req.getUser().isBlank()) {
            throw new InvalidBookingException("user is required");
        }
        if (req.getUser().length() > MAX_ID_TEXT_LENGTH) {
            throw new InvalidBookingException("user must be at most " + MAX_ID_TEXT_LENGTH + " characters");
        }
        // Length check only; the content of notes is never interpreted.
        if (req.getNotes() != null && req.getNotes().length() > 500) {
            throw new InvalidBookingException("notes must be at most 500 characters");
        }
        if (req.getItems() == null || req.getItems().isEmpty()) {
            throw new InvalidBookingException("items must contain at least one part");
        }
        Set<Long> seen = new HashSet<>();
        for (ReserveItemRequest item : req.getItems()) {
            if (item == null || item.getPartId() == null) {
                throw new InvalidBookingException("each item needs a partId");
            }
            if (item.getQuantity() == null || item.getQuantity() < 1) {
                throw new InvalidBookingException("quantity must be at least 1");
            }
            if (!seen.add(item.getPartId())) {
                throw new InvalidBookingException("part " + item.getPartId() + " is listed more than once");
            }
        }
    }

    /** Content identity for idempotency: job and items only, order-insensitive. user and notes are not part of it. */
    private String fingerprint(Long jobId, List<ReserveItemRequest> items) {
        return jobId + "|" + items.stream()
                .map(i -> i.getPartId() + "x" + i.getQuantity()).sorted().collect(Collectors.joining(","));
    }

    private Part findPart(String sku) {
        return dataStore.findPartBySku(sku).orElseThrow(() -> new IllegalArgumentException(
                "unknown sku '" + sku + "'; known skus are "
                        + dataStore.getAllParts().stream().map(Part::getSku).collect(Collectors.joining(", "))));
    }

    private int availableOf(Part part) {
        int reserved = reservations.stream()
                .filter(r -> r.getSku().equals(part.getSku()))
                .filter(r -> r.getStatus().isActive())
                .filter(r -> dataStore.findJob(r.getJobId())
                        .map(j -> j.getStatus() != JobStatus.CANCELLED).orElse(false))
                .mapToInt(PartReservation::getQuantity)
                .sum();
        return part.getQuantityOnHand() - reserved;
    }

    private Map<String, Object> row(Part part) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", part.getId());
        m.put("sku", part.getSku());
        m.put("name", part.getName());
        m.put("quantityOnHand", part.getQuantityOnHand());
        m.put("stock", part.getQuantityOnHand());
        m.put("available", availableOf(part));
        return m;
    }
}
