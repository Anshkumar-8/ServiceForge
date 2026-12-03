package com.serviceforge.dto;

import java.util.List;

/** Body of POST /api/jobs/{jobId}/reservations. notes is optional plain text and never read by any rule. */
public class ReserveRequest {

    private String requestId;
    private String user;
    private String notes;
    private List<ReserveItemRequest> items;

    public String getRequestId() {
        return requestId;
    }

    public void setRequestId(String requestId) {
        this.requestId = requestId;
    }

    public String getUser() {
        return user;
    }

    public void setUser(String user) {
        this.user = user;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public List<ReserveItemRequest> getItems() {
        return items;
    }

    public void setItems(List<ReserveItemRequest> items) {
        this.items = items;
    }
}
