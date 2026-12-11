import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IncidentForm } from './IncidentForm.jsx';

const users = [
  { id: '64b000000000000000000001', name: 'Alice Chen' },
  { id: '64b000000000000000000002', name: 'Bob Kumar' },
];

function setup(onSubmit = vi.fn().mockResolvedValue()) {
  const user = userEvent.setup();
  render(<IncidentForm users={users} submitLabel="Report incident" onSubmit={onSubmit} />);
  return { user, onSubmit };
}

describe('IncidentForm', () => {
  it('shows field errors and does not submit when the form is empty', async () => {
    const { user, onSubmit } = setup();
    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Title must be at least 5 characters')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
  });

  it('submits trimmed, normalised values', async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText('Title'), '  Checkout API down  ');
    await user.selectOptions(screen.getByLabelText('Severity'), 'SEV1');
    await user.type(screen.getByLabelText('Affected service'), 'Payments');
    await user.selectOptions(screen.getByLabelText('Assignee'), 'Bob Kumar');
    await user.type(screen.getByLabelText('Description'), 'All checkouts failing with 500.');
    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Checkout API down',
      description: 'All checkouts failing with 500.',
      severity: 'SEV1',
      service: 'payments',
      assignee: '64b000000000000000000002',
    });
  });

  it('shows server-side field errors under the right input', async () => {
    const serverError = {
      response: {
        status: 400,
        data: {
          error: {
            message: 'Validation failed',
            details: [{ field: 'assignee', message: 'Assignee does not exist' }],
          },
        },
      },
    };
    const { user } = setup(vi.fn().mockRejectedValue(serverError));
    await user.type(screen.getByLabelText('Title'), 'Checkout API down');
    await user.type(screen.getByLabelText('Affected service'), 'payments');
    await user.type(screen.getByLabelText('Description'), 'All checkouts failing with 500.');
    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(await screen.findByText('Assignee does not exist')).toBeInTheDocument();
  });
});
