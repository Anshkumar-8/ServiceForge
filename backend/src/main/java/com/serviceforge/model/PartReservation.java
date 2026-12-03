package com.serviceforge.model;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

/**
 * One reserved part for one job. A multi-part request is stored as one row per part, all sharing the same requestId.
 * The original four fields (id, sku, jobId, quantity) are unchanged; the rest is additive (Feature 2).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PartReservation {

    private final Long id;
    private final String sku;
    private final Long jobId;
    private final int quantity;
    private final Long partId;
    private final String user;
    // Plain text, stored and shown only. No rule may read it (pipeline/rules/job-notes-injection-guardrail.md).
    private final String notes;
    private final String requestId;
    private final String createdAt;
    private volatile ReservationStatus status = ReservationStatus.HELD;
    private volatile String decisionReason;

    public PartReservation(Long id, String sku, Long jobId, int quantity) {
        this(id, sku, jobId, quantity, null, null, null, null);
    }

    public PartReservation(Long id, String sku, Long jobId, int quantity, Long partId, String user, String notes,
                           String requestId) {
        this.id = id;
        this.sku = sku;
        this.jobId = jobId;
        this.quantity = quantity;
        this.partId = partId;
        this.user = user;
        this.notes = notes;
        this.requestId = requestId;
        this.createdAt = Instant.now().toString();
    }

    public Long getId() {
        return id;
    }

    public String getSku() {
        return sku;
    }

    public Long getJobId() {
        return jobId;
    }

    public int getQuantity() {
        return quantity;
    }

    public Long getPartId() {
        return partId;
    }

    public String getUser() {
        return user;
    }

    public String getNotes() {
        return notes;
    }

    public String getRequestId() {
        return requestId;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public ReservationStatus getStatus() {
        return status;
    }

    public void setStatus(ReservationStatus status) {
        this.status = status;
    }

    /** Set when the critic rejects a confirm; null otherwise. */
    public String getDecisionReason() {
        return decisionReason;
    }

    public void setDecisionReason(String decisionReason) {
        this.decisionReason = decisionReason;
    }
}
