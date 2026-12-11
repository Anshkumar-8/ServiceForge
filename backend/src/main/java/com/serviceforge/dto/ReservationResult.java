package com.serviceforge.dto;

import com.serviceforge.model.PartReservation;

import java.util.List;

/** Response of the job-scoped reserve: request-level data plus one row per reserved part (each with its own id). */
public class ReservationResult {

    private final String requestId;
    private final Long jobId;
    private final String user;
    private final String notes;
    private final String createdAt;
    private final List<PartReservation> reservations;

    public ReservationResult(String requestId, Long jobId, String user, String notes, String createdAt,
                             List<PartReservation> reservations) {
        this.requestId = requestId;
        this.jobId = jobId;
        this.user = user;
        this.notes = notes;
        this.createdAt = createdAt;
        this.reservations = reservations;
    }

    public String getRequestId() {
        return requestId;
    }

    public Long getJobId() {
        return jobId;
    }

    public String getUser() {
        return user;
    }

    public String getNotes() {
        return notes;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    /** Status of the first row (all rows of a request start HELD; rows are confirmed/released individually). */
    public String getStatus() {
        return reservations.get(0).getStatus().name();
    }

    public List<PartReservation> getReservations() {
        return reservations;
    }
}
