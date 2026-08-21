package com.deloitte.client;

import com.deloitte.dto.ProjectResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import java.util.List;

@FeignClient(name = "project-service")
public interface ProjectFeignClient {
    @GetMapping("/api/projects/{id}") ProjectResponse byId(@PathVariable Long id);
    @GetMapping("/api/projects/owner/{id}") List<ProjectResponse> byOwner(@PathVariable Long id);
}
