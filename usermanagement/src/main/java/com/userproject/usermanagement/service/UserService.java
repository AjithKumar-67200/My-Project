package com.userproject.usermanagement.service;

import com.userproject.usermanagement.dto.LoginRequest;
import com.userproject.usermanagement.dto.UserResponse;
import com.userproject.usermanagement.model.User;
import com.userproject.usermanagement.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Invalid username or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid username or password");
        }
        return UserResponse.from(user);
    }

    public UserResponse create(User user) {
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            throw new RuntimeException("Username already exists");
        }
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return UserResponse.from(userRepository.save(user));
    }

    public Page<UserResponse> list(int page, int size, String search) {
        PageRequest pageable = PageRequest.of(page, size);
        Page<User> result;
        if (search == null || search.isBlank()) {
            result = userRepository.findAll(pageable);
        } else {
            result = userRepository.search(search.trim(), pageable);
        }
        return result.map(UserResponse::from);
    }

    public UserResponse getById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return UserResponse.from(user);
    }

    public UserResponse update(Long id, User updated) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setFullName(updated.getFullName());
        user.setUsername(updated.getUsername());
        user.setEmail(updated.getEmail());
        user.setPhone(updated.getPhone());
        user.setAdmin(updated.isAdmin());

        if (updated.getPassword() != null && !updated.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(updated.getPassword()));
        }

        return UserResponse.from(userRepository.save(user));
    }

    public void delete(Long id, Long requesterId) {
        if (requesterId == null) {
            throw new RuntimeException("Only admin users can delete");
        }

        User requester = userRepository.findById(requesterId)
                .orElseThrow(() -> new RuntimeException("Only admin users can delete"));

        if (!requester.isAdmin()) {
            throw new RuntimeException("Only admin users can delete");
        }

        if (!userRepository.existsById(id)) {
            throw new RuntimeException("User not found");
        }
        userRepository.deleteById(id);
    }

    public void sendMail(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        System.out.println("Sending mail notification to: " + user.getEmail());
    }
}
