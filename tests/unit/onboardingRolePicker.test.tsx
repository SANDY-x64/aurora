import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OnboardingRolePicker } from '../../src/modules/authentication/OnboardingRolePicker';

describe('OnboardingRolePicker', () => {
  it('renders all four Aurora user onboarding options and updates selection', () => {
    const onSelect = vi.fn();
    render(<OnboardingRolePicker selected="casual" onSelect={onSelect} />);

    expect(screen.getByText('Casual User')).toBeInTheDocument();
    expect(screen.getByText('Content Creator')).toBeInTheDocument();
    expect(screen.getByText('Freelancer')).toBeInTheDocument();
    expect(screen.getByText('Content Creator + Freelancer')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Content Creator + Freelancer'));
    expect(onSelect).toHaveBeenCalledWith('creator_freelancer');
  });
});
