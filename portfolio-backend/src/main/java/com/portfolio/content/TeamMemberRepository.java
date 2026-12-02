package com.portfolio.content;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface TeamMemberRepository extends JpaRepository<TeamMember, UUID> {
    List<TeamMember> findByPublishedTrueOrderByDisplayOrderAscNameAsc();
    List<TeamMember> findAllByOrderByDisplayOrderAscNameAsc();

    @Query("select (count(tm) > 0) from TeamMember tm where tm.avatarUrl like concat('%', :assetId, '%')")
    boolean existsAvatarReferencing(@Param("assetId") String assetId);
}
