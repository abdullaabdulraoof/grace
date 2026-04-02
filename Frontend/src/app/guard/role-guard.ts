import { Injectable } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const RoleGuard = (allowedRoles: string[]): CanActivateFn => {
  return (route, state) => {
    const router = inject(Router);
    const userType = localStorage.getItem('userType');

    if (!userType || !allowedRoles.includes(userType)) {
      router.navigate(['/login']);
      return false;
    }

    return true;
  };
};
