import { Component, forwardRef, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
  NG_VALIDATORS,
  AbstractControl,
  ValidationErrors,
  Validator
} from '@angular/forms';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './star-rating.html',
  styleUrls: ['./star-rating.css'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => StarRating), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => StarRating), multi: true }
  ]
})
export class StarRating implements ControlValueAccessor, Validator {
  @Input() maxStars = 5;
  @Input() required = false;

  value = 0;
  stars: number[] = [];
  hoveredStar = 0;
  disabled = false;
  touched = false;

  private onChange: (value: number) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit() {
    this.stars = Array.from({ length: this.maxStars }, (_, i) => i + 1);
  }

  writeValue(value: number): void {
    this.value = value || 0;
  }

  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    if (this.required && (!control.value || control.value === 0)) {
      return { required: true };
    }
    return null;
  }

  selectStar(star: number): void {
    if (this.disabled) return;
    this.value = star;
    this.onChange(this.value);
    this.markAsTouched();
  }

  hoverStar(star: number): void {
    if (!this.disabled) this.hoveredStar = star;
  }

  resetHover(): void {
    this.hoveredStar = 0;
  }

  markAsTouched(): void {
    if (!this.touched) {
      this.touched = true;
      this.onTouched();
    }
  }

  isStarFilled(star: number): boolean {
    return star <= (this.hoveredStar || this.value);
  }
}
