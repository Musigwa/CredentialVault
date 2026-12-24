import { fireEvent, render, screen } from "@testing-library/react";
import Home from "./page";

jest.mock("@/hooks/useWallet", () => ({
  useWallet: jest.fn(),
}));

jest.mock("@/contexts/ThemeContext", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: jest.fn() }),
}));

jest.mock("@/components/ui/ThemeToggle", () => ({
  ThemeToggle: () => <button>Theme Toggle</button>,
}));

import { useWallet } from "@/hooks/useWallet";

const mockedUseWallet = useWallet as jest.MockedFunction<typeof useWallet>;

describe("CredentialVault page", () => {
  beforeEach(() => {
    mockedUseWallet.mockReturnValue({
      address: null,
      chainId: null,
      contract: null,
      provider: null,
      signer: null,
      connected: false,
      loading: false,
      error: null,
      connect: jest.fn(),
      disconnect: jest.fn(),
      switchNetwork: jest.fn(),
    });
  });

  it("shows disconnected and Sepolia setup state", () => {
    render(<Home />);

    expect(screen.getByText("Disconnected")).toBeInTheDocument();
    expect(screen.getByText("Connect Wallet")).toBeInTheDocument();
    expect(screen.getByText("Connect wallet to load events")).toBeInTheDocument();
  });

  it("requires a credential name before issuance", () => {
    mockedUseWallet.mockReturnValue({
      address: "0x334C0c0E71D5dC27e968C2A5e3385f3d5Fb4B385",
      chainId: 11155111,
      contract: {} as never,
      provider: null,
      signer: null,
      connected: true,
      loading: false,
      error: null,
      connect: jest.fn(),
      disconnect: jest.fn(),
      switchNetwork: jest.fn(),
    });

    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "Issue Credential" }));

    expect(screen.getByText("Enter a name")).toBeInTheDocument();
  });

  it("requires a credential ID before verification", () => {
    mockedUseWallet.mockReturnValue({
      address: "0x334C0c0E71D5dC27e968C2A5e3385f3d5Fb4B385",
      chainId: 11155111,
      contract: {} as never,
      provider: null,
      signer: null,
      connected: true,
      loading: false,
      error: null,
      connect: jest.fn(),
      disconnect: jest.fn(),
      switchNetwork: jest.fn(),
    });

    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "Verify" }));

    expect(screen.getByText("Enter a credential ID")).toBeInTheDocument();
  });
});
