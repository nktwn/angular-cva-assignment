import { Injectable } from '@angular/core';
import {
  FormGroup,
  FormControl,
  FormArray,
  Validators,
  AbstractControl,
  ValidationErrors,
  ValidatorFn
} from '@angular/forms';

export interface FieldConfig {
  type: 'text' | 'email' | 'number' | 'tel' | 'select' | 'checkbox' | 'star-rating' | 'group' | 'array';
  name: string;
  label: string;
  value?: any;
  placeholder?: string;
  options?: { label: string; value: any }[];
  validations?: ValidationConfig[];
  children?: FieldConfig[];
  disabled?: boolean;
}

export interface ValidationConfig {
  name: string;
  validator: any;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class DynamicForm {

  createControl(field: FieldConfig): AbstractControl {
    const validators = this.bindValidations(field.validations || [], field);

    switch (field.type) {
      case 'group':
        return this.createFormGroup(field.children || []);

      case 'array': {
        const arr = new FormArray(
          (field.value || []).map(() => this.createFormGroup(field.children || []))
        );

        if (arr.length === 0) {
          arr.push(this.createFormGroup(field.children || []));
        }

        if (validators.length) {
          arr.setValidators(validators);
        }

        return arr;
      }

      case 'checkbox': {
        return new FormControl(
          { value: field.value ?? false, disabled: field.disabled || false },
          validators
        );
      }

      default: {
        return new FormControl(
          { value: field.value ?? '', disabled: field.disabled || false },
          validators
        );
      }
    }
  }

  createFormGroup(fields: FieldConfig[]): FormGroup {
    const group: { [key: string]: AbstractControl } = {};
    fields.forEach(field => {
      group[field.name] = this.createControl(field);
    });
    return new FormGroup(group);
  }

  bindValidations(validations: ValidationConfig[], field?: FieldConfig): ValidatorFn[] {
    const validators: ValidatorFn[] = [];

    validations.forEach(validation => {
      switch (validation.name) {
        case 'required':
          validators.push(Validators.required);
          break;
        case 'requiredTrue':
          validators.push(Validators.requiredTrue);
          break;
        case 'email':
          validators.push(Validators.email);
          break;
        case 'minLength':
          validators.push(Validators.minLength(validation.validator));
          break;
        case 'maxLength':
          validators.push(Validators.maxLength(validation.validator));
          break;
        case 'min':
          validators.push(Validators.min(validation.validator));
          break;
        case 'max':
          validators.push(Validators.max(validation.validator));
          break;
        case 'pattern':
          validators.push(Validators.pattern(validation.validator));
          break;
        case 'minArrayLength':
          validators.push(this.minArrayLength(validation.validator));
          break;
      }
    });

    return validators;
  }

  private minArrayLength(min: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!(control instanceof FormArray)) return null;
      return control.length >= min ? null : { minArrayLength: true };
    };
  }

  getValidationMessage(field: FieldConfig, control: AbstractControl): string | null {
    if (!control || !control.errors || !control.touched) return null;

    const validations = field.validations || [];

    for (const validation of validations) {
      if (control.errors[validation.name]) {
        return validation.message;
      }
    }

    if (control.errors['minArrayLength']) {
      const v = validations.find(x => x.name === 'minArrayLength');
      return v?.message || 'Add at least one item';
    }

    return 'Invalid field';
  }
}
