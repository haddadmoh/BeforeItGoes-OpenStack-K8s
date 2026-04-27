package com.beforeitgoes.backend.dto.dtoDonations;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class SendMessageDto {
    private String content;
    private Long senderId;
}