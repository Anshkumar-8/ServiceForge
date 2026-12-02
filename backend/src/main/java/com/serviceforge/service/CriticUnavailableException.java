package com.serviceforge.service;

/** The reservation critic could not give a verdict. Mapped to 503 by ReservationController. */
public class CriticUnavailableException extends RuntimeException {

    public CriticUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
