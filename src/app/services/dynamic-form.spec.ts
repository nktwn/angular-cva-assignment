import { Injectable } from '@angular/core';
import { FormGroup, FormControl, FormArray, Validators, AbstractControl } from '@angular/forms';

export interface FieldConfig {
  type: 'text' | 'email' | 'number' | 'select' | 'checkbox' | 'star-rating' | 'group' | 'array';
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

@Injectable({
  providedIn: 'root'
})
export class DynamicForm {

  createControl(field: FieldConfig): AbstractControl {
    const validators = this.bindValidations(field.validations || []);

    switch (field.type) {
      case 'group':
        return this.createFormGroup(field.children || []);

      case 'array':
        return new FormArray(
          (field.value || []).map(() => this.createFormGroup(field.children || []))
        );

      default:
        const control = new FormControl(
          { value: field.value || '', disabled: field.disabled || false },
          validators
        );
        return control;
    }
  }

  createFormGroup(fields: FieldConfig[]): FormGroup {
    const group: { [key: string]: AbstractControl } = {};

    fields.forEach(field => {
      group[field.name] = this.createControl(field);
    });

    return new FormGroup(group);
  }

  bindValidations(validations: ValidationConfig[]): any[] {
    const validators: any[] = [];

    validations.forEach(validation => {
      switch (validation.name) {
        case 'required':
          validators.push(Validators.required);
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
      }
    });

    return validators;
  }

  getValidationMessage(field: FieldConfig, control: AbstractControl): string | null {
    if (!control.errors || !control.touched) return null;

    const validations = field.validations || [];

    for (const validation of validations) {
      if (control.errors[validation.name]) {
        return validation.message;
      }
    }

    return 'Invalid field';
  }
}
