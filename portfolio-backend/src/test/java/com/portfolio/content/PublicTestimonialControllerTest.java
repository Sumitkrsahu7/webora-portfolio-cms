package com.portfolio.content;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PublicTestimonialControllerTest {

    @Test
    void submitPublicReviewReturnsCreatedAndRejectsInvalidOrHoneypot() throws Exception {
        TestimonialRepository repo = mock(TestimonialRepository.class);
        ContentManagementService service = mock(ContentManagementService.class);
        TestimonialController controller = new TestimonialController(repo, service);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(controller).build();

        UUID id = UUID.randomUUID();
        when(service.createTestimonial(any(TestimonialRequest.class))).thenAnswer(inv -> {
            TestimonialRequest req = inv.getArgument(0);
            return new TestimonialResponse(
                id,
                req.name(),
                req.role(),
                req.company(),
                req.content(),
                null,
                "WRITTEN",
                null,
                null,
                req.projectTitle(),
                0,
                true,
                Instant.now(),
                Instant.now(),
                0L
            );
        });

        mockMvc.perform(
            post("/api/public/testimonials")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "Aarav Mehta",
                      "role": "Founder",
                      "company": "Northstar Retail",
                      "projectTitle": "E-Commerce Storefront",
                      "content": "Clear communication and fast delivery from start to finish."
                    }
                    """)
        )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Aarav Mehta"))
            .andExpect(jsonPath("$.published").value(true));

        // Short content (< 10 chars) rejected with 400
        mockMvc.perform(
            post("/api/public/testimonials")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "Test",
                      "content": "Too short"
                    }
                    """)
        )
            .andExpect(status().isBadRequest());

        // Honeypot filled rejected with 400
        mockMvc.perform(
            post("/api/public/testimonials")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "Bot",
                      "content": "Automated spam review message here.",
                      "hpField": "http://spam.example"
                    }
                    """)
        )
            .andExpect(status().isBadRequest());
    }

    @Test
    void submitPublicReviewEnforcesPerIpRateLimit() throws Exception {
        TestimonialRepository repo = mock(TestimonialRepository.class);
        ContentManagementService service = mock(ContentManagementService.class);
        TestimonialController controller = new TestimonialController(repo, service);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(controller).build();

        when(service.createTestimonial(any(TestimonialRequest.class))).thenReturn(
            new TestimonialResponse(
                UUID.randomUUID(), "Client", null, null,
                "Great engineering support and clean delivery.", null,
                "WRITTEN", null, null, null, 0, true, Instant.now(), Instant.now(), 0L
            )
        );

        String body = """
            {
              "name": "Client",
              "content": "Great engineering support and clean delivery."
            }
            """;

        for (int i = 0; i < 4; i++) {
            mockMvc.perform(
                post("/api/public/testimonials")
                    .with(req -> {
                        ((MockHttpServletRequest) req).setRemoteAddr("10.0.0.42");
                        return req;
                    })
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(body)
            ).andExpect(status().isCreated());
        }

        mockMvc.perform(
            post("/api/public/testimonials")
                .with(req -> {
                    ((MockHttpServletRequest) req).setRemoteAddr("10.0.0.42");
                    return req;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
        ).andExpect(status().isTooManyRequests());
    }
}
