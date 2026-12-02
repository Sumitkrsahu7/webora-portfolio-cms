
package com.portfolio.content;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface SiteProfileRepository
    extends JpaRepository<SiteProfile, UUID> {

    @Query("""
        select (count(sp) > 0) from SiteProfile sp
        where sp.avatarUrl like concat('%', :assetId, '%')
           or sp.resumeUrl like concat('%', :assetId, '%')
           or sp.logoUrl like concat('%', :assetId, '%')
        """)
    boolean existsMediaReferencing(@Param("assetId") String assetId);
}
