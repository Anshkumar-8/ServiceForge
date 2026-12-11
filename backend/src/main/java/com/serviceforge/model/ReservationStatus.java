package com.serviceforge.model;

/** HELD -> CONFIRMED, HELD -> REJECTED, HELD or CONFIRMED -> RELEASED (Feature 2, D14). */
public enum ReservationStatus {
    HELD, CONFIRMED, REJECTED, RELEASED;

    /** HELD and CONFIRMED reservations count against available stock. */
    public boolean isActive() {
        return this == HELD || this == CONFIRMED;
    }
}
