import { Component, Input, OnDestroy, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormGroup,
  FormArray,
  AbstractControl,
  FormControl
} from '@angular/forms';
import { Subscription } from 'rxjs';

import { DynamicForm, FieldConfig } from '../../services/dynamic-form';
import { StarRating } from '../star-rating/star-rating';

@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StarRating],
  templateUrl: './dynamic-form.html',
  styleUrls: ['./dynamic-form.css']
})
export class DynamicFormComponent implements OnInit, OnDestroy {
  @Input() config: FieldConfig[] = [];
  @Input() parentForm?: FormGroup;
  @Input() initialValue?: any;

  @Output() submitted = new EventEmitter<any>();
  @Output() draftChange = new EventEmitter<any>();

  form!: FormGroup;
  private sub?: Subscription;

  constructor(private dynamicFormService: DynamicForm) {}

  ngOnInit() {
    if (this.parentForm) {
      this.form = this.parentForm;
    } else {
      this.form = this.dynamicFormService.createFormGroup(this.config);

      if (this.initialValue) {
        this.applyInitialValue(this.config, this.form, this.initialValue);
      }

      this.sub = this.form.valueChanges.subscribe(v => {
        this.draftChange.emit(v);
      });
    }
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  getControl(name: string): AbstractControl | null {
    return this.form.get(name);
  }

  getFormArray(name: string): FormArray {
    return this.form.get(name) as FormArray;
  }

  addArrayItem(field: FieldConfig): void {
    const array = this.getFormArray(field.name);
    const group = this.dynamicFormService.createFormGroup(field.children || []);
    array.push(group);
  }

  removeArrayItem(fieldName: string, index: number): void {
    if (index === 0) return;

    const array = this.getFormArray(fieldName);
    array.removeAt(index);
  }

  getValidationMessage(field: FieldConfig): string | null {
    const control = this.getControl(field.name);
    if (!control) return null;
    return this.dynamicFormService.getValidationMessage(field, control);
  }

  getNestedInvalid(groupName: string, controlName: string): boolean {
    const ctrl = this.form.get(`${groupName}.${controlName}`);
    return !!(ctrl?.invalid && ctrl?.touched);
  }

  getNestedValidationMessage(groupField: FieldConfig, childField: FieldConfig): string | null {
    const ctrl = this.form.get(`${groupField.name}.${childField.name}`);
    if (!ctrl) return null;
    return this.dynamicFormService.getValidationMessage(childField, ctrl);
  }

  getArrayInvalid(arrayName: string, i: number, controlName: string): boolean {
    const ctrl = this.form.get(`${arrayName}.${i}.${controlName}`);
    return !!(ctrl?.invalid && ctrl?.touched);
  }

  getArrayValidationMessage(arrayField: FieldConfig, childField: FieldConfig, i: number): string | null {
    const ctrl = this.form.get(`${arrayField.name}.${i}.${childField.name}`);
    if (!ctrl) return null;
    return this.dynamicFormService.getValidationMessage(childField, ctrl);
  }

  onSubmit(event?: Event): void {
    if (this.parentForm) return;

    event?.preventDefault();

    this.markFormGroupTouched(this.form);

    if (this.form.valid) {
      const data = JSON.parse(JSON.stringify(this.form.value));
      this.submitted.emit(data);
      this.showSuccessNotification();
    } else {
      this.showErrorNotification();
    }
  }

  private markFormGroupTouched(formGroup: FormGroup | FormArray) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);

      if (control instanceof FormControl) {
        control.markAsTouched();
      } else if (control instanceof FormGroup || control instanceof FormArray) {
        this.markFormGroupTouched(control);
      }
    });
  }

  reset(): void {
    this.form.reset();
    this.draftChange.emit(this.form.value);
  }

  private applyInitialValue(fields: FieldConfig[], group: FormGroup, value: any) {
    for (const field of fields) {
      const ctrl = group.get(field.name);
      const v = value?.[field.name];

      if (!ctrl) continue;

      if (ctrl instanceof FormGroup && field.type === 'group') {
        this.applyInitialValue(field.children || [], ctrl, v);
      } else if (ctrl instanceof FormArray && field.type === 'array') {
        const arrVal: any[] = Array.isArray(v) ? v : [];
        const targetLen = Math.max(1, arrVal.length || 1);

        while (ctrl.length < targetLen) {
          ctrl.push(this.dynamicFormService.createFormGroup(field.children || []));
        }
        while (ctrl.length > targetLen) {
          ctrl.removeAt(ctrl.length - 1);
        }

        for (let i = 0; i < targetLen; i++) {
          const itemGroup = ctrl.at(i) as FormGroup;
          this.applyInitialValue(field.children || [], itemGroup, arrVal[i] || {});
        }
      } else {
        ctrl.patchValue(v ?? ctrl.value, { emitEvent: false });
      }
    }
  }

  private showSuccessNotification(): void {
    const notification = document.createElement('div');
    notification.className = 'custom-notification success';
    notification.innerHTML = `
      <div class="notification-content">
        <div class="notification-icon">✓</div>
        <div class="notification-text">
          <strong>Success!</strong>
          <p>Form submitted successfully.</p>
        </div>
      </div>
    `;
    document.body.appendChild(notification);

    setTimeout(() => notification.classList.add('show'), 10);
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 2500);
  }

  private showErrorNotification(): void {
    const notification = document.createElement('div');
    notification.className = 'custom-notification error';
    notification.innerHTML = `
      <div class="notification-content">
        <div class="notification-icon">✕</div>
        <div class="notification-text">
          <strong>Error!</strong>
          <p>Please fill all required fields correctly.</p>
        </div>
      </div>
    `;
    document.body.appendChild(notification);

    setTimeout(() => notification.classList.add('show'), 10);
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 2500);
  }
}
