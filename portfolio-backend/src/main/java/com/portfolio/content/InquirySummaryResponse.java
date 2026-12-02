package com.portfolio.content;

/**
 * Lightweight aggregate counts for the admin inquiry overview and inbox header.
 */
public record InquirySummaryResponse(
    long total,
    long quotes,
    long newCount,
    long readCount,
    long repliedCount
) {
    public static InquirySummaryResponse empty() {
        return new InquirySummaryResponse(0L, 0L, 0L, 0L, 0L);
    }
}
