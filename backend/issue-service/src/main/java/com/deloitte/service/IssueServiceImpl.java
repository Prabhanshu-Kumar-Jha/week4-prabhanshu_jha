package com.deloitte.service;

import com.deloitte.client.ProjectFeignClient;
import com.deloitte.client.UserFeignClient;
import com.deloitte.dto.IssueRequest;
import com.deloitte.dto.IssueResponse;
import com.deloitte.dto.ProjectResponse;
import com.deloitte.dto.UserResponse;
import com.deloitte.entity.Issue;
import com.deloitte.entity.IssueStatus;
import com.deloitte.exception.ResourceNotFoundException;
import com.deloitte.repository.IssueRepository;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class IssueServiceImpl implements IssueService {
    private final IssueRepository repo;
    private final UserFeignClient users;
    private final ProjectFeignClient projects;

    public IssueResponse create(IssueRequest request) {
        validateAssignee(request.getProjectId(), request.getAssigneeId());
        Issue issue = Issue.builder()
                .summary(request.getSummary())
                .description(request.getDescription())
                .projectId(request.getProjectId())
                .assigneeId(request.getAssigneeId())
                .priority(request.getPriority())
                .status(request.getStatus() == null ? IssueStatus.OPEN : request.getStatus())
                .build();
        return map(repo.save(issue));
    }

    public List<IssueResponse> all() { return maps(repo.findAll()); }
    public IssueResponse get(Long id) { return map(entity(id)); }

    public IssueResponse update(Long id, IssueRequest request) {
        validateAssignee(request.getProjectId(), request.getAssigneeId());
        Issue issue = entity(id);
        issue.setSummary(request.getSummary());
        issue.setDescription(request.getDescription());
        issue.setProjectId(request.getProjectId());
        issue.setAssigneeId(request.getAssigneeId());
        issue.setPriority(request.getPriority());
        if (request.getStatus() != null) issue.setStatus(request.getStatus());
        return map(repo.save(issue));
    }

    public void delete(Long id) { repo.delete(entity(id)); }
    public List<IssueResponse> project(Long id) { return maps(repo.findByProjectId(id)); }

    public List<IssueResponse> owner(Long id) {
        List<ProjectResponse> owned;
        try {
            owned = projects.byOwner(id);
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Project owner user " + id + " not found");
        } catch (FeignException.BadRequest e) {
            throw new IllegalArgumentException("ownerId must identify a PROJECT_OWNER user");
        }
        List<Long> ids = owned.stream().map(ProjectResponse::getId).toList();
        return ids.isEmpty() ? List.of() : maps(repo.findByProjectIdIn(ids));
    }

    public List<IssueResponse> assignee(Long id) { return maps(repo.findByAssigneeId(id)); }
    public List<IssueResponse> assigneeUsername(String name) { return assignee(users.byUsername(name).getId()); }

    private void validateAssignee(Long projectId, Long assigneeId) {
        ProjectResponse project = projects.byId(projectId);
        // Null is a deliberate backlog state. Owners can surface these issues in
        // the assignment queue and route them when capacity is available.
        if (assigneeId == null) return;
        UserResponse assignee = users.byId(assigneeId);
        boolean registeredAssignee = "ASSIGNEE".equals(assignee.getRole());
        boolean ownsSelectedProject = "PROJECT_OWNER".equals(assignee.getRole())
                && Objects.equals(project.getOwnerId(), assignee.getId());
        if (!registeredAssignee && !ownsSelectedProject) {
            throw new IllegalArgumentException(
                    "Assignee must be a registered ASSIGNEE or the owner of the selected project");
        }
    }

    private Issue entity(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Issue " + id + " not found"));
    }

    private List<IssueResponse> maps(List<Issue> issues) { return issues.stream().map(this::map).toList(); }

    private IssueResponse map(Issue issue) {
        return IssueResponse.builder()
                .id(issue.getId())
                .summary(issue.getSummary())
                .description(issue.getDescription())
                .projectId(issue.getProjectId())
                .assigneeId(issue.getAssigneeId())
                .priority(issue.getPriority())
                .status(issue.getStatus())
                .createdAt(issue.getCreatedAt())
                .updatedAt(issue.getUpdatedAt())
                .build();
    }
}
