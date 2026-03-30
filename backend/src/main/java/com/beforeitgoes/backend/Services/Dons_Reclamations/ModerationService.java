package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Repositories.Dons_Reclamations.BannedWordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ModerationService {

    private final BannedWordRepository bannedWordRepo;

    public void checkContent(String... texts) {
        List<String> bannedWords = bannedWordRepo.findAllWords();
        for (String text : texts) {
            if (text == null) continue;
            String lower = text.toLowerCase();
            for (String word : bannedWords) {
                if (lower.contains(word)) {
                    throw new RuntimeException(
                            "MODERATION: Your message contains inappropriate content."
                    );
                }
            }
        }
    }
}