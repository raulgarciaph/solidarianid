import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminService {
  validateEmail(email: string): boolean {
    if (!email || email.trim().length === 0) return false;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(email.trim());

    if (!isValid) return false;

    const parts = email.trim().split('@');
    if (parts.length !== 2) return false;

    const [localPart, domain] = parts;

    if (localPart.startsWith('.') || localPart.endsWith('.')) return false;

    if (localPart.includes('..') || domain.includes('..')) return false;

    if (!domain.includes('.')) return false;

    if (domain.startsWith('-') || domain.endsWith('-')) return false;

    return true;
  }

  validatePhone(phone: string): boolean {
    if (!phone || phone.trim().length === 0) return false;

    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    const isValidFormat = phoneRegex.test(phone.trim());
    const digitCount = phone.replace(/\D/g, '').length;

    return isValidFormat && digitCount >= 9;
  }

  validateFullName(name: string): boolean {
    if (!name || name.trim().length === 0) return false;

    const trimmedName = name.trim();
    const nameParts = trimmedName.split(' ').filter((part) => part.length > 0);

    if (nameParts.length < 2 || trimmedName.length < 5) return false;

    const nameRegex = /^[a-záéíóúñ\s\-']+$/i;
    if (!nameRegex.test(trimmedName)) return false;

    return true;
  }

  capitalizeName(name: string): string {
    if (!name) return '';

    return name
      .trim()
      .split(' ')
      .map((word) => {
        if (word.length === 0) return word;
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(' ');
  }

  validateAdmin(adminData: {
    fullName: string;
    email: string;
    phone: string;
  }): { valid: boolean; errors: Record<string, string> } {
    const errors: Record<string, string> = {};

    if (!this.validateFullName(adminData.fullName)) {
      errors.fullName =
        'El nombre completo debe contener al menos nombre y apellido';
    }

    if (!this.validateEmail(adminData.email)) {
      errors.email = 'El email no es válido';
    }

    if (!this.validatePhone(adminData.phone)) {
      errors.phone = 'El teléfono debe tener al menos 9 dígitos';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
    };
  }

  validateLogin(loginData: { email: string; password: string }): {
    valid: boolean;
    error?: string;
  } {
    const { email, password } = loginData;

    if (!email || email.trim().length === 0) {
      return {
        valid: false,
        error: 'El correo electrónico es requerido',
      };
    }

    if (!this.validateEmail(email)) {
      return {
        valid: false,
        error: 'El formato del correo electrónico no es válido',
      };
    }

    if (!password || password.length === 0) {
      return {
        valid: false,
        error: 'La contraseña es requerida',
      };
    }

    if (password.length < 8) {
      return {
        valid: false,
        error: 'La contraseña debe tener al menos 8 caracteres',
      };
    }

    if (password.length > 128) {
      return {
        valid: false,
        error: 'La contraseña es demasiado larga',
      };
    }

    return { valid: true };
  }
}
