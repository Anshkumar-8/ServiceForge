package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import com.serviceforge.model.Part;
import com.serviceforge.model.PartReservation;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Parts stock and reservation, kept deliberately small for the MCP tools get_part_stock and reserve_part.
 * Available = on hand minus reservations of jobs that are not CANCELLED. Check and reserve are one atomic step.
 * Error mapping (same convention as JobController): IllegalArgumentException -> 404, IllegalStateException -> 409,
 * InvalidBookingException -> 400.
 */
@Service
public class PartService {

    private final MockDataStore dataStore;
    private final List<PartReservation> reservations = new ArrayList<>();
    private long nextReservationId = 1;
    private final Object lock = new Object();

    public PartService(MockDataStore dataStore) {
        this.dataStore = dataStore;
    }

    /** One row per part: sku, name, quantityOnHand, available. */
    public List<Map<String, Object>> listParts() {
        synchronized (lock) {
            return dataStore.getAllParts().stream().map(this::row).collect(Collectors.toList());
        }
    }

    public Map<String, Object> getPart(String sku) {
        synchronized (lock) {
            return row(findPart(sku));
        }
    }

    public PartReservation reserve(String sku, Long jobId, Integer quantity) {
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
            int available = availableOf(part);
            if (quantity > available) {
                throw new IllegalStateException("insufficient stock for " + sku + ": requested "
                        + quantity + ", available " + available);
            }
            PartReservation reservation = new PartReservation(nextReservationId++, sku, jobId, quantity);
            reservations.add(reservation);
            return reservation;
        }
    }

    /** Removes a reservation (whole quantity); availability is derived, so stock is restored. Unknown id -> 404. */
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

    /** Current reservations in creation order, optionally filtered by sku and/or jobId. Unknown sku -> 404. */
    public List<PartReservation> listReservations(String sku, Long jobId) {
        synchronized (lock) {
            if (sku != null) {
                findPart(sku);
            }
            return reservations.stream()
                    .filter(r -> sku == null || r.getSku().equals(sku))
                    .filter(r -> jobId == null || r.getJobId().equals(jobId))
                    .collect(Collectors.toList());
        }
    }

    private Part findPart(String sku) {
        return dataStore.findPartBySku(sku).orElseThrow(() -> new IllegalArgumentException(
                "unknown sku '" + sku + "'; known skus are "
                        + dataStore.getAllParts().stream().map(Part::getSku).collect(Collectors.joining(", "))));
    }

    private int availableOf(Part part) {
        int reserved = reservations.stream()
                .filter(r -> r.getSku().equals(part.getSku()))
                .filter(r -> dataStore.findJob(r.getJobId())
                        .map(j -> j.getStatus() != JobStatus.CANCELLED).orElse(false))
                .mapToInt(PartReservation::getQuantity)
                .sum();
        return part.getQuantityOnHand() - reserved;
    }

    private Map<String, Object> row(Part part) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("sku", part.getSku());
        m.put("name", part.getName());
        m.put("quantityOnHand", part.getQuantityOnHand());
        m.put("available", availableOf(part));
        return m;
    }
}
