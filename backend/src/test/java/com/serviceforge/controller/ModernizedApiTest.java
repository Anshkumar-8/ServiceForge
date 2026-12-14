package com.serviceforge.controller;

import com.serviceforge.dto.ApiError;
import com.serviceforge.service.InvalidBookingException;
import org.junit.jupiter.api.Test;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ModernizedApiTest {
    @Test
    void healthEndpointReturnsOkOutsideApi() throws Exception {
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new HealthController()).build();
        mvc.perform(get("/health")).andExpect(status().isOk());
    }
}
