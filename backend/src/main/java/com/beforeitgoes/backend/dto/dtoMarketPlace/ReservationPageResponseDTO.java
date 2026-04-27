package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ReservationPageResponseDTO {

    private List<ReservationResponseDTO> content;
    private int     currentPage;
    private int     pageSize;
    private long    totalElements;
    private int     totalPages;
    private boolean isFirst;
    private boolean isLast;
}