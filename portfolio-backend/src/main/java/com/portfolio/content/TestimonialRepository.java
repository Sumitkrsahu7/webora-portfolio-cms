package com.portfolio.content;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface TestimonialRepository
    extends JpaRepository<Testimonial, UUID> {

    List<Testimonial> findAllByOrderByDisplayOrderAscCreatedAtDesc();

    List<Testimonial> findByPublishedTrueOrderByDisplayOrderAscCreatedAtDesc();

    @Query("""
        select (count(t) > 0) from Testimonial t
        where t.avatarUrl like concat('%', :assetId, '%')
           or t.thumbnailUrl like concat('%', :assetId, '%')
        """)
    boolean existsMediaReferencing(@Param("assetId") String assetId);
}