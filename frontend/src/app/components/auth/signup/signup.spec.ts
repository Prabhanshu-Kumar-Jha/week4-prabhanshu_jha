import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule, provideRouter } from '@angular/router';

import { Alert } from '../../shared/ui/ui-primitives';
import { Signup } from './signup';

describe('Signup form validation', () => {
  let fixture: ComponentFixture<Signup>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [Signup, Alert],
      imports: [ReactiveFormsModule, RouterModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(Signup);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function control(id: string): HTMLInputElement | HTMLSelectElement {
    return fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement;
  }

  function submitButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
  }

  function set(id: string, value: string): void {
    const element = control(id);
    element.value = value;
    element.dispatchEvent(new Event('input'));
    element.dispatchEvent(new Event('change'));
    element.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  }

  function fillValidForm(): void {
    set('name', 'Alex Assignee');
    set('username', 'alex.a');
    set('signup-email', 'alex@deloitte.local');
    set('signup-password', 'secret123');
    set('confirm-password', 'secret123');
    fixture.detectChanges();
  }

  it('disables submit while the form is empty', () => {
    expect(submitButton().disabled).toBe(true);
  });

  it('enables submit once every required field is valid', () => {
    fillValidForm();
    expect(submitButton().disabled).toBe(false);
  });

  it('rejects a password shorter than the backend minimum of 8', () => {
    fillValidForm();
    set('signup-password', 'short');
    set('confirm-password', 'short');
    expect(submitButton().disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('at least 8 characters');
  });

  it('rejects mismatched passwords', () => {
    fillValidForm();
    set('confirm-password', 'different1');
    expect(submitButton().disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('#confirm-error')?.textContent).toContain(
      'do not match',
    );
  });

  it('rejects a username containing spaces', () => {
    fillValidForm();
    set('username', 'alex a');
    expect(submitButton().disabled).toBe(true);
  });

  it('rejects a profile image that is not an absolute http URL', () => {
    fillValidForm();
    set('profileImage', 'avatar.png');
    expect(submitButton().disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('#image-error')).not.toBeNull();
  });

  it('accepts an empty profile image because the field is optional', () => {
    fillValidForm();
    set('profileImage', '');
    expect(submitButton().disabled).toBe(false);
  });

  it('posts only the fields SignupRequest declares, never confirmPassword', () => {
    fillValidForm();
    set('role', 'ASSIGNEE');
    submitButton().click();

    const request = http.expectOne('/api/users');
    expect(Object.keys(request.request.body as object).sort()).toEqual([
      'email',
      'name',
      'password',
      'profileImage',
      'role',
      'username',
    ]);
    request.flush({}, { status: 201, statusText: 'Created' });
  });

  it('surfaces the backend 409 message when the account already exists', () => {
    fillValidForm();
    submitButton().click();

    http
      .expectOne('/api/users')
      .flush(
        { status: 409, message: 'Email or username already exists' },
        { status: 409, statusText: 'Conflict' },
      );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Email or username already exists');
  });
});
