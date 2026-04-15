package com.example.inventorysystem;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "app.auth.max-failed-logins=2",
        "app.auth.lockout-ms=5000"
})
class SecurityIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    @WithMockUser(roles = {"USER"})
    void inventoryCreateShouldBeForbiddenForUserRole() throws Exception {
        String payload = """
                {
                  "sku":"SKU-ROLE-1",
                  "name":"Role Test Item",
                  "description":"x",
                  "category":"General",
                  "supplier":"Default",
                  "quantityOnHand":10,
                  "reorderLevel":2,
                  "unitPrice":5.50
                }
                """;
        mockMvc.perform(post("/api/inventory/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = {"ADMIN"})
    void inventoryCreateShouldBeAllowedForAdminRole() throws Exception {
        String payload = """
                {
                  "sku":"SKU-ROLE-2",
                  "name":"Role Test Item Admin",
                  "description":"x",
                  "category":"General",
                  "supplier":"Default",
                  "quantityOnHand":10,
                  "reorderLevel":2,
                  "unitPrice":5.50
                }
                """;
        mockMvc.perform(post("/api/inventory/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated());
    }

    @Test
    void loginShouldReturnTooManyRequestsAfterRepeatedFailures() throws Exception {
        String payload = """
                {
                  "username":"admin",
                  "password":"incorrect-password"
                }
                """;
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    @WithMockUser(roles = {"USER"})
    void auditEventsShouldBeForbiddenForUserRole() throws Exception {
        mockMvc.perform(get("/api/audit/events"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void auditEventsShouldSupportSortAndPaginationForAdmin() throws Exception {
        String exportPayload = """
                {
                  "reportName":"LOW_STOCK_REPORT",
                  "format":"CSV"
                }
                """;
        mockMvc.perform(post("/api/audit/exports")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(exportPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/audit/events")
                        .param("action", "REPORT_EXPORT_CSV")
                        .param("actor", "adm")
                        .param("sortBy", "action")
                        .param("sortDir", "asc")
                        .param("page", "0")
                        .param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", notNullValue()))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(5))
                .andExpect(jsonPath("$.totalElements", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.items[0].action").value("REPORT_EXPORT_CSV"))
                .andExpect(jsonPath("$.items[0].actor").value("admin"));
    }
}
