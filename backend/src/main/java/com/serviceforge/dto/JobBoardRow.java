package com.serviceforge.dto;

import com.serviceforge.model.JobStatus;

import java.time.LocalDateTime;

public class JobBoardRow {
    private final Long id;
    private final String customerName;
    private final String technicianName;
    private final LocalDateTime startTime;
    private final LocalDateTime endTime;
    private final JobStatus status;

    public JobBoardRow(Long id, String customerName, String technicianName,
                       LocalDateTime startTime, LocalDateTime endTime, JobStatus status) {
        this.id = id;
        this.customerName = customerName;
        this.technicianName = technicianName;
        this.startTime = startTime;
        this.endTime = endTime;
        this.status = status;
    }

    public Long getId() { return id; }
    public String getCustomerName() { return customerName; }
    public String getTechnicianName() { return technicianName; }
    public LocalDateTime getStartTime() { return startTime; }
    public LocalDateTime getEndTime() { return endTime; }
    public JobStatus getStatus() { return status; }
}
