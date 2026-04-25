package com.beforeitgoes.backend.delivery;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Verifies that POST /deliveries/{id}/assign is accessible
 * only to VENDOR and ADMIN roles.
 * DeliveryMan is no longer a User role — RECYCLE_PARTNER removed.
 */
@SpringBootTest
@AutoConfigureMockMvc
class DeliverySecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("VENDOR can call POST /deliveries/1/assign — gets 409 (business), not 403")
    @WithMockUser(username = "vendor@test.com", roles = "VENDOR")
    void vendor_canAccess_assign() throws Exception {
        mockMvc.perform(post("/deliveries/1/assign"))
               .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("ADMIN can call POST /deliveries/1/assign — gets 409 (business), not 403")
    @WithMockUser(username = "admin@test.com", roles = "ADMIN")
    void admin_canAccess_assign() throws Exception {
        mockMvc.perform(post("/deliveries/1/assign"))
               .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("CLIENT gets 403 on POST /deliveries/1/assign")
    @WithMockUser(username = "client@test.com", roles = "CLIENT")
    void client_isForbidden_assign() throws Exception {
        mockMvc.perform(post("/deliveries/1/assign"))
               .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Anonymous gets 401 on POST /deliveries/1/assign")
    void anonymous_isUnauthorized_assign() throws Exception {
        mockMvc.perform(post("/deliveries/1/assign"))
               .andExpect(status().isUnauthorized());
    }
}
