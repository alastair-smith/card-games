import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from './button';
import { toast } from './toast';

// Storybook's preview renders the Toaster around every story. Toasts outlast
// their story, so each story shows its own message. It stays until closed, to
// be looked at, and the story fills the screen so it includes the toast
const meta = {
  title: 'UI Components / Toast',
  args: { message: 'Alice burns the discard pile with a 10' },
  render: ({ message }) => (
    <div className='min-h-svh'>
      <Button
        onClick={() =>
          toast.info(message, { duration: Number.POSITIVE_INFINITY })
        }
      >
        Show toast
      </Button>
    </div>
  ),
} satisfies Meta<{ message: string }>;

export default meta;

type Story = StoryObj<typeof meta>;

async function showToast(canvasElement: HTMLElement, message: string) {
  const page = within(canvasElement.ownerDocument.body);
  await userEvent.click(page.getByRole('button', { name: 'Show toast' }));
  const toastMessage = await page.findByText(message);
  const toastElement = toastMessage.closest('[data-sonner-toast]');
  if (!(toastElement instanceof HTMLElement)) {
    throw new Error('Toast not found');
  }
  return { page, toastMessage, toastElement: within(toastElement) };
}

export const Shown: Story = {
  play: async ({ args, canvasElement }) => {
    const { toastMessage, toastElement } = await showToast(
      canvasElement,
      args.message,
    );
    await waitFor(() => expect(toastMessage).toBeVisible());
    await expect(
      toastElement.getByRole('button', { name: 'Close toast' }),
    ).toBeVisible();
  },
};

export const Closed: Story = {
  args: { message: 'Alice turned over the Four of Clubs' },
  play: async ({ args, canvasElement }) => {
    const { page, toastElement } = await showToast(canvasElement, args.message);
    await userEvent.click(
      toastElement.getByRole('button', { name: 'Close toast' }),
    );
    await waitFor(() =>
      expect(page.queryByText(args.message)).not.toBeInTheDocument(),
    );
  },
};
