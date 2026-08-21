package com.deloitte.service;

import com.deloitte.client.IssueFeignClient;
import com.deloitte.client.ProjectFeignClient;
import com.deloitte.client.UserFeignClient;
import com.deloitte.dto.CommentRequest;
import com.deloitte.dto.CommentResponse;
import com.deloitte.dto.IssueReference;
import com.deloitte.dto.ProjectReference;
import com.deloitte.dto.UserReference;
import com.deloitte.entity.Comment;
import com.deloitte.exception.ForbiddenException;
import com.deloitte.exception.ResourceNotFoundException;
import com.deloitte.repository.CommentRepository;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class CommentServiceImpl implements CommentService {
    private final CommentRepository repo;
    private final IssueFeignClient issues;
    private final UserFeignClient users;
    private final ProjectFeignClient projects;

    public CommentResponse create(CommentRequest request) {
        validateReferences(request);
        return map(repo.save(Comment.builder()
                .issueId(request.getIssueId())
                .authorId(request.getAuthorId())
                .body(request.getBody())
                .build()));
    }

    public List<CommentResponse> all() { return maps(repo.findAll()); }
    public CommentResponse get(Long id) { return map(entity(id)); }

    public CommentResponse update(Long id, CommentRequest request) {
        Comment comment = entity(id);
        validateReferences(request);
        comment.setIssueId(request.getIssueId());
        comment.setAuthorId(request.getAuthorId());
        comment.setBody(request.getBody());
        return map(repo.save(comment));
    }

    public void delete(Long id) { repo.delete(entity(id)); }
    public List<CommentResponse> byIssue(Long id) { return maps(repo.findByIssueIdOrderByCreatedAtAsc(id)); }

    public List<CommentResponse> mine(Long userId) {
        UserReference user;
        try {
            user = users.byId(userId);
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("User " + userId + " not found");
        }

        Set<Long> issueIds = new LinkedHashSet<>();
        issues.byAssignee(userId).stream().map(IssueReference::getId).forEach(issueIds::add);
        if ("PROJECT_OWNER".equals(user.getRole())) {
            issues.byOwner(userId).stream().map(IssueReference::getId).forEach(issueIds::add);
        }
        return issueIds.isEmpty()
                ? List.of()
                : maps(repo.findByIssueIdInOrderByCreatedAtDesc(issueIds));
    }

    private void validateReferences(CommentRequest request) {
        IssueReference issue;
        try {
            issue = issues.byId(request.getIssueId());
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Issue " + request.getIssueId() + " not found");
        }
        try {
            users.byId(request.getAuthorId());
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Author user " + request.getAuthorId() + " not found");
        }
        ProjectReference project;
        try {
            project = projects.byId(issue.getProjectId());
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException(
                    "Project " + issue.getProjectId() + " not found for issue " + request.getIssueId());
        }
        if (!Objects.equals(request.getAuthorId(), project.getOwnerId())
                && !Objects.equals(request.getAuthorId(), issue.getAssigneeId())) {
            throw new ForbiddenException("Author must be the issue assignee or the project owner");
        }
    }

    private Comment entity(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Comment " + id + " not found"));
    }

    private List<CommentResponse> maps(List<Comment> comments) { return comments.stream().map(this::map).toList(); }

    private CommentResponse map(Comment comment) {
        return CommentResponse.builder()
                .id(comment.getId())
                .issueId(comment.getIssueId())
                .authorId(comment.getAuthorId())
                .body(comment.getBody())
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .build();
    }
}
