package com.serviceforge.service;

/** Result of a reservation critic review. */
public record CriticVerdict(boolean approved, String reason) {

    public static CriticVerdict approve() {
        return new CriticVerdict(true, null);
    }

    public static CriticVerdict reject(String reason) {
        return new CriticVerdict(false, reason);
    }
}
