/* eslint-disable */
import React from 'react';
import { describe, expect, it, afterEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { implementerToolsConfigStore, temporaryConfigStore, Type } from '@egen-civitas/esm-framework/src/internal';
import { Configuration } from './configuration.component';
const mockImplToolsConfig = {
  '@egen-civitas/mario': {
    hasHat: {
      _type: Type.Boolean,
      _default: true,
      _value: false,
      _source: 'provided',
    },
    hatUuid: {
      _type: Type.UUID,
      _default: 'c64b8446-145e-49a3-98eb-ae37333bedf1',
      _value: '38c650cf-85d5-41b4-b0b1-46709248acca',
      _source: 'provided',
    },
    numberFingers: {
      _type: Type.Number,
      _default: 10,
      _value: 8,
      _source: "child's drawing",
    },
    nemesisName: {
      _type: Type.String,
      _default: 'Wario',
      _value: 'Waluigi',
      _source: 'fool',
    },
    mustacheUuid: {
      _type: Type.UUID,
      _default: '7e5b9aa1-69fb-45c0-90f5-edc66e23c81d',
      _value: '181aee4a-5664-42da-8699-c36d28083bd0',
      _source: 'temporary config',
    },
  },
  '@egen-civitas/luigi': {
    favoriteNumbers: {
      _type: Type.Array,
      _elements: { _type: Type.Number },
      _default: [0],
      _value: [4, 12],
      _source: 'provided',
    },
  },
  '@egen-civitas/bowser': {
    minions: {
      _type: Type.Array,
      _elements: {
        name: { _type: Type.String },
        canJump: { _type: Type.Boolean, _default: false },
      },
      _default: [],
      _value: [
        { name: 'goomba', canJump: false },
        { name: 'koopa', canJump: true },
      ],
      _source: 'provided',
    },
  },
  '@egen-civitas/peach': {
    weapons: {
      _type: Type.Object,
      _elements: { _type: Type.Number },
      _default: {},
      _value: { gloves: 2, parasol: 1 },
    },
  },
};

describe('Configuration', () => {
  afterEach(() => {
    implementerToolsConfigStore.setState({ config: {} });
    temporaryConfigStore.setState({ config: {} });
  });

  function renderConfiguration() {
    render(<Configuration />);
  }

  it('renders the configuration component inside the implementer tools panel', () => {
    renderConfiguration();

    screen.findByRole('textbox', { name: /search configuration/i });
    screen.getByRole('switch', { name: /json editor/i });
    screen.getByRole('switch', { name: /ui editor/i });
    screen.getByRole('button', { name: /clear local config/i });
    screen.getByRole('button', { name: /download config/i });
  });

  it('displays correct boolean value and editor', async () => {
    const user = userEvent.setup();

    implementerToolsConfigStore.setState({
      config: {
        '@egen-civitas/mario': mockImplToolsConfig['@egen-civitas/mario'],
      },
    });

    renderConfiguration();

    screen.findByText('hasHat');
    const rowElement = screen.getByText('hasHat').closest('[data-slot="structured-list-row"]');
    expect(rowElement).toBeInTheDocument();

    if (rowElement) {
      const row = within(rowElement as HTMLElement);
      const editButton = row.getByRole('button', { name: /edit/i });
      await user.click(editButton);
      const editor = row.getByRole('checkbox');
      expect(editor).not.toBeChecked();

      await user.click(editor);
      expect(editor).toBeChecked();
      await user.click(row.getByText('Save'));

      expect(temporaryConfigStore.setState).toHaveBeenCalledWith({
        config: { '@egen-civitas/mario': { hasHat: true } },
      });
    }
  });

  it('displays correct number value and editor', async () => {
    const user = userEvent.setup();

    implementerToolsConfigStore.setState({
      config: {
        '@egen-civitas/mario': mockImplToolsConfig['@egen-civitas/mario'],
      },
    });

    renderConfiguration();

    screen.findByText('numberFingers');
    const rowElement = screen.getByText('numberFingers').closest('[data-slot="structured-list-row"]');
    expect(rowElement).toBeInTheDocument();

    if (rowElement) {
      const row = within(rowElement as HTMLElement);
      const valueButton = row.getByText('8');
      expect(valueButton).toBeInTheDocument();

      const editButton = row.getByRole('button', { name: /edit/i });

      await user.click(editButton);

      const editor = await row.findByRole('spinbutton');

      expect(editor).toHaveAttribute('type', 'number');

      await user.clear(editor);
      await user.type(editor, '11');
      await user.click(row.getByText('Save'));

      expect(temporaryConfigStore.setState).toHaveBeenCalledWith({
        config: { '@egen-civitas/mario': { numberFingers: 11 } },
      });
    }
  });

  it('displays correct string value and editor', async () => {
    const user = userEvent.setup();

    implementerToolsConfigStore.setState({
      config: {
        '@egen-civitas/mario': mockImplToolsConfig['@egen-civitas/mario'],
      },
    });

    renderConfiguration();

    screen.findByText('nemesisName');
    const rowElement = screen.getByText('nemesisName').closest('[data-slot="structured-list-row"]');
    expect(rowElement).toBeInTheDocument();

    if (rowElement) {
      const row = within(rowElement as HTMLElement);
      const editButton = row.getByRole('button', { name: /edit/i });

      await user.click(editButton);

      const editor = await row.findByRole('textbox');

      await user.clear(editor);
      await user.type(editor, 'Bowser');
      await user.click(row.getByText('Save'));

      expect(temporaryConfigStore.setState).toHaveBeenCalledWith({
        config: { '@egen-civitas/mario': { nemesisName: 'Bowser' } },
      });
    }
  });

  it('displays correct UUID value and editor', async () => {
    const user = userEvent.setup();

    implementerToolsConfigStore.setState({
      config: {
        '@egen-civitas/mario': mockImplToolsConfig['@egen-civitas/mario'],
      },
    });

    renderConfiguration();

    screen.findByText('mustacheUuid');
    const rowElement = screen.getByText('mustacheUuid').closest('[data-slot="structured-list-row"]');
    expect(rowElement).toBeInTheDocument();

    if (rowElement) {
      const row = within(rowElement as HTMLElement);
      row.getByText('181aee4a-5664-42da-8699-c36d28083bd0');

      const editButton = row.getByRole('button', { name: /edit/i });

      await user.click(editButton);

      const editor = await row.findByRole('textbox');

      await user.clear(editor);
      const newUuid = '34f03796-f0e2-4f64-9e9a-28fb49a94baf';
      await user.type(editor, newUuid);
      await user.click(row.getByText('Save'));

      expect(temporaryConfigStore.setState).toHaveBeenCalledWith({
        config: { '@egen-civitas/mario': { mustacheUuid: newUuid } },
      });
    }
  });

  it('renders an array editor for simple arrays that behaves correctly', async () => {
    const user = userEvent.setup();

    implementerToolsConfigStore.setState({
      config: {
        '@egen-civitas/luigi': mockImplToolsConfig['@egen-civitas/luigi'],
      },
    });

    renderConfiguration();

    screen.findByText('favoriteNumbers');
    const rowElement = screen.getByText('favoriteNumbers').closest('[data-slot="structured-list-row"]');
    expect(rowElement).toBeInTheDocument();

    if (rowElement) {
      const row = within(rowElement as HTMLElement);

      const editButton = row.getByRole('button', { name: /edit/i });

      await user.click(editButton);
      // expect(inputs[0]).toHaveValue(4);
      // expect(inputs[1]).toHaveValue(12);
      const firstValue = row.getByDisplayValue('4');
      expect(firstValue).toHaveAttribute('type', 'number');

      await user.clear(firstValue);
      await user.type(firstValue, '5');

      const secondRowElement = row.getByDisplayValue('12').closest('[data-slot="structured-list-row"]');

      expect(secondRowElement).toBeInTheDocument();
      // I can't get the add or remove buttons to work in tests.
      if (secondRowElement) {
        await user.click(
          within(secondRowElement as HTMLElement).getByRole('button', { name: /remove/i }),
        );
        // await waitForElementToBeRemoved(() => row.getByDisplayValue("12"));
      }
      await user.click(row.getByRole('button', { name: /add/i }));
      // let rows = await row.findAllByRole("spinbutton");
      // let newInput = rows[rows.length - 1];
      // user.type(newInput, "11");
      // user.click(row.getByText("Add"));
      // rows = await row.findAllByRole("spinbutton");
      // newInput = rows[rows.length - 1];
      // user.type(newInput, "13");
      // user.click(row.getByText("Save"));
      // expect(mockSetTemporaryConfigValue).toHaveBeenCalledWith(["@egen-civitas/luigi", "favoriteNumbers"], [5, 11, 13]);
    }
  });

  it('handles hovering over config tree items without crashing', async () => {
    const user = userEvent.setup();

    implementerToolsConfigStore.setState({
      config: {
        '@egen-civitas/mario': {
          hasHat: mockImplToolsConfig['@egen-civitas/mario'].hasHat,
          weapons: {
            gloves: {
              _type: Type.Number,
              _default: 0,
              _value: 2,
              _source: 'provided',
            },
          },
        },
      },
    });

    renderConfiguration();

    // Find and hover over a leaf node (hasHat)
    const hasHatElement = await screen.findByText('hasHat');
    await user.hover(hasHatElement);

    // Find and hover over a branch node (weapons) - this should not crash
    const weaponsElement = await screen.findByText('weapons');
    await user.hover(weaponsElement);

    // Both elements should still be in the document (no crash occurred)
    expect(hasHatElement).toBeInTheDocument();
    expect(weaponsElement).toBeInTheDocument();
  });
});
