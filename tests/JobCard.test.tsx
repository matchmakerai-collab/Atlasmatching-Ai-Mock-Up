import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import JobCard from '../components/JobCard';
import { makeJob } from './factories';

const renderCard = (job = makeJob()) =>
  render(
    <MemoryRouter>
      <JobCard job={job} />
    </MemoryRouter>
  );

describe('JobCard', () => {
  it('renders the job summary details', () => {
    renderCard(makeJob({ title: 'Logistics Manager', company: 'Atlas Staffing Solutions' }));

    expect(screen.getByRole('heading', { name: 'Logistics Manager' })).toBeInTheDocument();
    expect(screen.getByText('Atlas Staffing Solutions')).toBeInTheDocument();
    expect(screen.getByText('Spokane, WA')).toBeInTheDocument();
    expect(screen.getByText('Direct Placement')).toBeInTheDocument();
    expect(screen.getByText('$30.00 - $40.00 / hr')).toBeInTheDocument();
  });

  it('links to the job detail route', () => {
    renderCard(makeJob({ id: 'job-42' }));

    expect(screen.getByRole('link')).toHaveAttribute('href', '/job/job-42');
  });

  it('renders every skill tag', () => {
    renderCard(makeJob({ skills: ['Forklift', 'SAP', 'Safety'] }));

    ['Forklift', 'SAP', 'Safety'].forEach(skill => {
      expect(screen.getByText(skill)).toBeInTheDocument();
    });
  });

  it('shows the new badge for freshly scraped jobs', () => {
    renderCard(makeJob({ isNew: true }));

    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.getByRole('link').className).toContain('ring-amber-500/20');
  });

  it('hides the new badge for existing jobs', () => {
    renderCard(makeJob({ isNew: false }));

    expect(screen.queryByText('New')).not.toBeInTheDocument();
    expect(screen.getByRole('link').className).not.toContain('ring-amber-500/20');
  });
});
