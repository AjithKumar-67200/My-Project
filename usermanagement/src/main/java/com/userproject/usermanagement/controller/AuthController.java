package com.userproject.usermanagement.controller;

import com.userproject.usermanagement.dto.LoginRequest;
import com.userproject.usermanagement.dto.UserResponse;
import com.userproject.usermanagement.service.UserService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:3000")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/login")
    public UserResponse login(@RequestBody LoginRequest request) {
        return userService.login(request);
    }
}
