import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusActions } from './StatusActions.jsx';

const POSTMORTEM = 'Root cause was a bad config push; rolled back and added a lint step.';

describe('StatusActions', () => {
  it('renders one button per allowed transition', () => {
    render(
      <StatusActions allowedTransitions={['investigating', 'resolved']} onChangeStatus={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Start investigating' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resolve' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reopen' })).not.toBeInTheDocument();
  });

  it('sends a status change with an optional note', async () => {
    const user = userEvent.setup();
    const onChangeStatus = vi.fn().mockResolvedValue();
    render(
      <StatusActions allowedTransitions={['investigating']} onChangeStatus={onChangeStatus} />,
    );

    await user.click(screen.getByRole('button', { name: 'Start investigating' }));
    await user.type(screen.getByLabelText(/note for the timeline/i), 'Checking logs');
    await user.click(screen.getByRole('button', { name: 'Start investigating' }));

    expect(onChangeStatus).toHaveBeenCalledWith({
      status: 'investigating',
      note: 'Checking logs',
      postmortem: undefined,
    });
  });

  it('will not resolve without a postmortem of at least 20 characters', async () => {
    const user = userEvent.setup();
    const onChangeStatus = vi.fn().mockResolvedValue();
    render(<StatusActions allowedTransitions={['resolved']} onChangeStatus={onChangeStatus} />);

    await user.click(screen.getByRole('button', { name: 'Resolve' }));
    await user.type(screen.getByLabelText(/postmortem summary/i), 'fixed it');
    await user.click(screen.getByRole('button', { name: 'Resolve' }));

    expect(onChangeStatus).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 20 characters/);

    await user.type(screen.getByLabelText(/postmortem summary/i), ` ${POSTMORTEM}`);
    await user.click(screen.getByRole('button', { name: 'Resolve' }));
    expect(onChangeStatus).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'resolved', postmortem: `fixed it ${POSTMORTEM}` }),
    );
  });

  it('shows the server error message if the change is rejected', async () => {
    const user = userEvent.setup();
    const conflict = {
      response: {
        status: 409,
        data: { error: { message: 'This incident was just updated by someone else.' } },
      },
    };
    render(
      <StatusActions
        allowedTransitions={['investigating']}
        onChangeStatus={vi.fn().mockRejectedValue(conflict)}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Start investigating' }));
    await user.click(screen.getByRole('button', { name: 'Start investigating' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('updated by someone else');
  });
});
