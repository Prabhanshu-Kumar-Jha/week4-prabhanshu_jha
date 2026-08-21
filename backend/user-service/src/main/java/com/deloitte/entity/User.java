package com.deloitte.entity;
import jakarta.persistence.*; import lombok.*; import java.time.LocalDateTime;
@Entity @Table(name="users") @Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User { @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(nullable=false) private String name; @Column(nullable=false,unique=true) private String username; @Column(nullable=false,unique=true) private String email; @Column(nullable=false) private String password; private String profileImage; @Enumerated(EnumType.STRING) @Column(nullable=false) private Role role; @Column(nullable=false) private LocalDateTime createdAt; @PrePersist void create(){if(createdAt==null)createdAt=LocalDateTime.now();} }
