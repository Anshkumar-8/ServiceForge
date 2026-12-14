package com.serviceforge.controller;

import com.serviceforge.dto.ApiError;
import com.serviceforge.service.CriticUnavailableException;
import com.serviceforge.service.InvalidBookingException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ApiErrorAdvice {
    @ExceptionHandler({InvalidBookingException.class, HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ApiError> badRequest(Exception exception) {
        String message;
        if (exception instanceof InvalidBookingException invalid) {
            message = invalid.getMessage();
        } else if (exception instanceof HttpMessageNotReadableException) {
            message = "request body is missing or is not valid JSON";
        } else {
            message = "path id must be a number";
        }
        return ResponseEntity.badRequest().body(new ApiError(message));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> notFound(IllegalArgumentException exception) {
        return ResponseEntity.status(404).body(new ApiError(exception.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiError> conflict(IllegalStateException exception) {
        return ResponseEntity.status(409).body(new ApiError(exception.getMessage()));
    }

    @ExceptionHandler(CriticUnavailableException.class)
    public ResponseEntity<ApiError> criticUnavailable(CriticUnavailableException exception) {
        return ResponseEntity.status(503).body(new ApiError(exception.getMessage()));
    }
}
