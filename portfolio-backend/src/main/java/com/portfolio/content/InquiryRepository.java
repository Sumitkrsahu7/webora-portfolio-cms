package com.portfolio.content;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface InquiryRepository extends JpaRepository<Inquiry, UUID> {

    List<Inquiry> findAllByOrderByCreatedAtDesc();

    @Query("""
        select i from Inquiry i
        where (:status is null or i.status = :status)
          and (:inquiryType is null or i.inquiryType = :inquiryType)
          and (
            :searchPattern is null
            or lower(i.name) like :searchPattern escape '!'
            or lower(i.email) like :searchPattern escape '!'
            or lower(coalesce(i.subject, '')) like :searchPattern escape '!'
            or lower(coalesce(i.companyName, '')) like :searchPattern escape '!'
            or lower(coalesce(i.selectedPackage, '')) like :searchPattern escape '!'
            or lower(i.message) like :searchPattern escape '!'
          )
        order by i.createdAt desc
    """)
    Page<Inquiry> searchAdminInquiries(
        @Param("status") String status,
        @Param("inquiryType") String inquiryType,
        @Param("searchPattern") String searchPattern,
        Pageable pageable
    );

    @Query("""
        select
            count(i),
            coalesce(sum(case when upper(i.inquiryType) = 'QUOTE' then 1L else 0L end), 0L),
            coalesce(sum(case when upper(i.status) = 'NEW' then 1L else 0L end), 0L),
            coalesce(sum(case when upper(i.status) = 'READ' then 1L else 0L end), 0L),
            coalesce(sum(case when upper(i.status) = 'REPLIED' then 1L else 0L end), 0L)
        from Inquiry i
    """)
    List<Object[]> summarizeCounts();
}