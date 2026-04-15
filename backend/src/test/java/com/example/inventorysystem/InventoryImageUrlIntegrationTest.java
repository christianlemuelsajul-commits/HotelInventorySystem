package com.example.inventorysystem;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "app.upload.dir=target/test-uploads-integration"
})
class InventoryImageUrlIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @WithMockUser(roles = {"ADMIN"})
    void imageUploadAndItemRoundTripShouldPersistReturnedUrl() throws Exception {
        String sku = "SKU-IMG-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "sample.png",
                "image/png",
                new byte[]{(byte) 137, 80, 78, 71, 13, 10, 26, 10}
        );

        MvcResult uploadResult = mockMvc.perform(multipart("/api/inventory/items/upload-image")
                        .file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").value(org.hamcrest.Matchers.startsWith("/uploads/")))
                .andReturn();

        String initialImageUrl = JsonPath.read(uploadResult.getResponse().getContentAsString(), "$.imageUrl");
        String updatedImageUrl = "https://cdn.example.com/images/towel-v2.png";

        String createPayload = """
                {
                  "sku":"%s",
                  "name":"Image Roundtrip Item",
                  "description":"Item used for image URL roundtrip integration test",
                  "imageUrl":"%s",
                  "category":"Linen",
                  "supplier":"Acme",
                  "quantityOnHand":12,
                  "reorderLevel":3,
                  "unitPrice":7.50
                }
                """.formatted(sku, initialImageUrl);

        MvcResult createResult = mockMvc.perform(post("/api/inventory/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.imageUrl").value(initialImageUrl))
                .andReturn();

        Long createdId = JsonPath.read(createResult.getResponse().getContentAsString(), "$.id");

        String updatePayload = """
                {
                  "sku":"%s",
                  "name":"Image Roundtrip Item Updated",
                  "description":"Item used for image URL roundtrip integration test",
                  "imageUrl":"%s",
                  "category":"Linen",
                  "supplier":"Acme",
                  "quantityOnHand":15,
                  "reorderLevel":4,
                  "unitPrice":8.25
                }
                """.formatted(sku, updatedImageUrl);

        mockMvc.perform(put("/api/inventory/items/{id}", createdId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(createdId))
                .andExpect(jsonPath("$.imageUrl").value(updatedImageUrl));

        mockMvc.perform(get("/api/inventory/items/{id}", createdId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(createdId))
                .andExpect(jsonPath("$.imageUrl").value(updatedImageUrl));
    }
}
