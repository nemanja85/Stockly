import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Skeleton, SkeletonTable, SkeletonText } from './Skeleton';

describe('Skeleton', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<Skeleton />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('merges a custom className with the base styles', () => {
    const { container } = render(<Skeleton className="h-8 w-44" />);

    expect(container.firstElementChild).toHaveClass('h-8', 'w-44', 'rounded-md', 'bg-slate-200');
  });

  it('supports dark mode', () => {
    const { container } = render(<Skeleton />);

    expect(container.firstElementChild).toHaveClass('dark:bg-slate-800');
  });

  it('pulses only when motion is allowed', () => {
    const { container } = render(<Skeleton />);

    expect(container.firstElementChild).toHaveClass('motion-safe:animate-pulse');
    expect(container.firstElementChild).not.toHaveClass('animate-pulse');
  });
});

describe('SkeletonText', () => {
  function getLines(container: HTMLElement) {
    return Array.from(container.firstElementChild?.children ?? []);
  }

  it('renders three lines by default', () => {
    const { container } = render(<SkeletonText />);

    expect(getLines(container)).toHaveLength(3);
  });

  it('renders the requested number of lines', () => {
    const { container } = render(<SkeletonText lines={5} />);

    expect(getLines(container)).toHaveLength(5);
  });

  it('makes the last line shorter than the others', () => {
    const { container } = render(<SkeletonText lines={3} />);
    const lines = getLines(container);

    expect(lines[0]).toHaveClass('w-full');
    expect(lines[1]).toHaveClass('w-full');
    expect(lines[2]).toHaveClass('w-2/3');
  });

  it('keeps a single line full width', () => {
    const { container } = render(<SkeletonText lines={1} />);

    expect(getLines(container)[0]).toHaveClass('w-full');
  });

  it('is hidden from assistive technology', () => {
    const { container } = render(<SkeletonText />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('adds a custom className to the wrapper', () => {
    const { container } = render(<SkeletonText className="max-w-sm" />);

    expect(container.firstElementChild).toHaveClass('max-w-sm');
  });
});

describe('SkeletonTable', () => {
  function getRows(container: HTMLElement) {
    return Array.from(container.querySelectorAll('.grid'));
  }

  it('announces a single status with the default label', () => {
    render(<SkeletonTable />);

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('uses a custom label', () => {
    render(<SkeletonTable label="Loading products…" />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading products…');
  });

  it('renders a header row plus five rows by default', () => {
    const { container } = render(<SkeletonTable />);

    expect(getRows(container)).toHaveLength(6);
  });

  it('renders four columns per row by default', () => {
    const { container } = render(<SkeletonTable />);

    getRows(container).forEach((row) => {
      expect(row.children).toHaveLength(4);
    });
  });

  it('respects custom rows and columns', () => {
    const { container } = render(<SkeletonTable rows={2} columns={3} />);
    const rows = getRows(container);

    expect(rows).toHaveLength(3);

    rows.forEach((row) => {
      expect(row.children).toHaveLength(3);
    });
  });

  it('hides the placeholder blocks from assistive technology', () => {
    const { container } = render(<SkeletonTable />);

    expect(getRows(container)[0].parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('makes the first column wider than the others', () => {
    const { container } = render(<SkeletonTable rows={1} columns={3} />);
    const dataRow = getRows(container)[1];

    expect(dataRow.children[0]).toHaveClass('w-3/4');
    expect(dataRow.children[1]).toHaveClass('w-1/2');
  });
});
