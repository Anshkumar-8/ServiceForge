package com.serviceforge.service;

import com.serviceforge.model.PartReservation;

/**
 * Replaceable check run inside Confirm (Feature 2, D15). Implementations may throw to signal "unavailable";
 * the service then answers 503 and leaves the reservation HELD.
 */
public interface ReservationCritic {

    /** @param availableForPart current derived available stock for the reservation's part (includes this hold). */
    CriticVerdict review(PartReservation reservation, int availableForPart);
}
