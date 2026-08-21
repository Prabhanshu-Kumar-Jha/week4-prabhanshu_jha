import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { RouterModule } from '@angular/router';

import { Login } from './login';

/**
 * Exercised through the DOM rather than the component class, because the
 * template-driven form only exists once the template is rendered.
 */
describe('Login form validation', () => {
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [Login],
      imports: [FormsModule, RouterModule],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    // NgForm registers its controls asynchronously, so the form is only
    // meaningfully "invalid" after a second change-detection pass.
    await fixture.whenStable();
    fixture.detectChanges();
  });

  function field(id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  }

  function submitButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
  }

  async function type(id: string, value: string): Promise<void> {
    const input = field(id);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('disables submit while the form is empty', () => {
    expect(submitButton().disabled).toBe(true);
  });

  it('shows a required message when email is left blank', async () => {
    await type('email', '');
    expect(fixture.nativeElement.querySelector('#email-error')?.textContent).toContain('required');
  });

  it('rejects an address that is not a valid email', async () => {
    await type('email', 'not-an-email');
    expect(fixture.nativeElement.querySelector('#email-error')?.textContent).toContain(
      'valid email',
    );
    expect(submitButton().disabled).toBe(true);
  });

  it('enables submit once both fields are valid', async () => {
    await type('email', 'owner@deloitte.local');
    await type('password', 'secret123');
    expect(submitButton().disabled).toBe(false);
  });

  it('associates the error message with the input for assistive technology', async () => {
    await type('email', 'nope');
    expect(field('email').getAttribute('aria-describedby')).toBe('email-error');
    expect(field('email').getAttribute('aria-invalid')).toBe('true');
  });

  it('toggles the password field between hidden and visible', () => {
    const toggle = fixture.nativeElement.querySelector('.input-affix button') as HTMLButtonElement;
    expect(field('password').type).toBe('password');

    toggle.click();
    fixture.detectChanges();

    expect(field('password').type).toBe('text');
  });
});
