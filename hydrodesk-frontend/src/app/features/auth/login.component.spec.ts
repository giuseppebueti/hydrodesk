import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';
import { AuthApiService } from '../../core/auth/auth-api.service';

describe('LoginComponent', () => {
  it('delegates login to Keycloak', async () => {
    const auth = jasmine.createSpyObj<AuthApiService>('AuthApiService', ['login']);
    auth.login.and.returnValue(Promise.resolve());

    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [{ provide: AuthApiService, useValue: auth }, provideRouter([])]
    });

    const fixture = TestBed.createComponent(LoginComponent);
    await fixture.componentInstance.submit();

    expect(auth.login).toHaveBeenCalledWith(window.location.origin);
  });
});
