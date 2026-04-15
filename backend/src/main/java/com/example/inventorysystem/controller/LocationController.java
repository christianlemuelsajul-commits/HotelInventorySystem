package com.example.inventorysystem.controller;

import com.example.inventorysystem.dto.LocationDto;
import com.example.inventorysystem.dto.LocationRequest;
import com.example.inventorysystem.entity.Location;
import com.example.inventorysystem.exception.BadRequestException;
import com.example.inventorysystem.exception.ResourceNotFoundException;
import com.example.inventorysystem.repository.LocationRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/inventory/locations")
@CrossOrigin(originPatterns = "http://localhost:*", allowCredentials = "true")
public class LocationController {
    private final LocationRepository locationRepository;

    public LocationController(LocationRepository locationRepository) {
        this.locationRepository = locationRepository;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public List<LocationDto> getLocations() {
        return locationRepository.findAll().stream()
                .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
                .map(location -> new LocationDto(location.getId(), location.getName(), location.getActive()))
                .toList();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<LocationDto> createLocation(@Valid @RequestBody LocationRequest request) {
        String name = request.name().trim();
        if (locationRepository.existsByName(name)) {
            throw new BadRequestException("Location already exists: " + name);
        }
        Location location = new Location();
        location.setName(name);
        location.setActive(true);
        Location saved = locationRepository.save(location);
        LocationDto dto = new LocationDto(saved.getId(), saved.getName(), saved.getActive());
        return ResponseEntity.created(URI.create("/api/inventory/locations/" + saved.getId())).body(dto);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public LocationDto updateLocation(@PathVariable Long id, @Valid @RequestBody LocationRequest request) {
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Location not found: " + id));
        String name = request.name().trim();
        if (!location.getName().equalsIgnoreCase(name) && locationRepository.existsByName(name)) {
            throw new BadRequestException("Location already exists: " + name);
        }
        location.setName(name);
        Location saved = locationRepository.save(location);
        return new LocationDto(saved.getId(), saved.getName(), saved.getActive());
    }

}

