import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, DatePipe, JsonPipe, isPlatformBrowser } from '@angular/common';
import { DynamicFormComponent } from './components/dynamic-form/dynamic-form';
import { FieldConfig } from './services/dynamic-form';

type Submission = {
  id: number;
  createdAt: string;
  data: any;
  expanded: boolean;
};

const STORAGE_SUBMISSIONS = 'acva_submissions_v1';
const STORAGE_DRAFT = 'acva_draft_v1';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, DatePipe, JsonPipe, DynamicFormComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  title = 'Advanced Frontend Assignment 3';

  submissions: Submission[] = [];
  draftValue: any = null;

  private nextId = 1;
  private isBrowser = false;

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    if (!this.isBrowser) return;

    const rawHistory = localStorage.getItem(STORAGE_SUBMISSIONS);
    if (rawHistory) {
      try {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) {
          this.submissions = parsed.map((s: any) => ({
            id: Number(s.id) || 0,
            createdAt: String(s.createdAt || new Date().toISOString()),
            data: s.data ?? {},
            expanded: false,
          }));

          this.nextId =
            (this.submissions.reduce((m, s) => Math.max(m, s.id), 0) || 0) + 1;
        }
      } catch {
      }
    }

    const rawDraft = localStorage.getItem(STORAGE_DRAFT);
    if (rawDraft) {
      try {
        this.draftValue = JSON.parse(rawDraft);
      } catch {
        this.draftValue = null;
      }
    }
  }

  formConfig: FieldConfig[] = [
    {
      type: 'text',
      name: 'fullName',
      label: 'Full Name *',
      placeholder: 'Enter your full name',
      validations: [
        { name: 'required', validator: null, message: 'Name is required' },
        { name: 'minLength', validator: 3, message: 'Name must be at least 3 characters' },
      ],
    },
    {
      type: 'email',
      name: 'email',
      label: 'Email Address *',
      placeholder: 'your.email@example.com',
      validations: [
        { name: 'required', validator: null, message: 'Email is required' },
        { name: 'email', validator: null, message: 'Invalid email format' },
      ],
    },
    {
      type: 'star-rating',
      name: 'rating',
      label: 'Rate Our Service *',
      validations: [{ name: 'required', validator: null, message: 'Please provide a rating' }],
    },
    {
      type: 'select',
      name: 'country',
      label: 'Country *',
      options: [
        { label: 'Kazakhstan', value: 'kz' },
        { label: 'Russia', value: 'ru' },
        { label: 'USA', value: 'us' },
        { label: 'Germany', value: 'de' },
      ],
      validations: [{ name: 'required', validator: null, message: 'Please select a country' }],
    },
    {
      type: 'checkbox',
      name: 'agreeTerms',
      label: 'I agree to terms and conditions *',
      validations: [{ name: 'requiredTrue', validator: null, message: 'You must agree to terms' }],
    },
    {
      type: 'group',
      name: 'address',
      label: 'Address',
      children: [
        {
          type: 'text',
          name: 'street',
          label: 'Street *',
          placeholder: 'Street address',
          validations: [{ name: 'required', validator: null, message: 'Street is required' }],
        },
        {
          type: 'text',
          name: 'city',
          label: 'City *',
          placeholder: 'City',
          validations: [{ name: 'required', validator: null, message: 'City is required' }],
        },
      ],
    },
    {
      type: 'array',
      name: 'phones',
      label: 'Phone Numbers *',
      value: [{}],
      validations: [
        { name: 'minArrayLength', validator: 1, message: 'Add at least one phone number' },
      ],
      children: [
        {
          type: 'tel',
          name: 'number',
          label: 'Phone *',
          placeholder: '+7 777 123 45 67',
          validations: [
            { name: 'required', validator: null, message: 'Phone is required' },
            {
              name: 'pattern',
              validator: '^\\+?[0-9][0-9\\s\\-()]{7,}$',
              message: 'Enter a valid phone number',
            },
          ],
        },
        {
          type: 'select',
          name: 'type',
          label: 'Type *',
          value: 'mobile',
          options: [
            { label: 'Mobile', value: 'mobile' },
            { label: 'Home', value: 'home' },
            { label: 'Work', value: 'work' },
          ],
          validations: [{ name: 'required', validator: null, message: 'Select a phone type' }],
        },
      ],
    },
  ];

  onDraftChange(v: any) {
    this.draftValue = v;
    if (!this.isBrowser) return;

    try {
      localStorage.setItem(STORAGE_DRAFT, JSON.stringify(v));
    } catch {
    }
  }

  onFormSubmitted(value: any) {
    const data = JSON.parse(JSON.stringify(value));

    this.submissions = [
      {
        id: this.nextId++,
        createdAt: new Date().toISOString(),
        data,
        expanded: false,
      },
      ...this.submissions,
    ];

    this.persistHistory();

    if (this.isBrowser) {
      localStorage.removeItem(STORAGE_DRAFT);
    }
    this.draftValue = null;
  }

  toggle(id: number) {
    this.submissions = this.submissions.map((s) =>
      s.id === id ? { ...s, expanded: !s.expanded } : s
    );
    this.persistHistory();
  }

  remove(id: number) {
    this.submissions = this.submissions.filter((s) => s.id !== id);
    this.persistHistory();
  }

  clearHistory() {
    this.submissions = [];
    this.persistHistory();
  }

  trackById(_: number, item: Submission) {
    return item.id;
  }

  private persistHistory() {
    if (!this.isBrowser) return;

    try {
      const normalized = this.submissions.map((s) => ({
        id: s.id,
        createdAt: s.createdAt,
        data: s.data,
      }));
      localStorage.setItem(STORAGE_SUBMISSIONS, JSON.stringify(normalized));
    } catch {
    }
  }
}
