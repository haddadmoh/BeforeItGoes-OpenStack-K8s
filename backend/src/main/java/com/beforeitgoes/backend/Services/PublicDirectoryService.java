package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.users.PublicDirectoryUserResponseDto;
import com.beforeitgoes.backend.dto.users.UserMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PublicDirectoryService {

    private final UserRepository userRepository;

    public PublicDirectoryService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<PublicDirectoryUserResponseDto> getActiveVendors() {
        return userRepository.findAllByRoleAndStatusOrderByUpdatedAtDescFullNameAsc(Role.VENDOR, Status.ACTIVE).stream()
                .map(UserMapper::toPublicDirectoryResponseDto)
                .toList();
    }

    public List<PublicDirectoryUserResponseDto> getActiveRecyclePartners() {
        return userRepository.findAllByRoleAndStatusOrderByUpdatedAtDescFullNameAsc(Role.RECYCLE_PARTNER, Status.ACTIVE).stream()
                .map(UserMapper::toPublicDirectoryResponseDto)
                .toList();
    }
}
