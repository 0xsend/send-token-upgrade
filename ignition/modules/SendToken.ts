// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://hardhat.org/ignition

import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const TOKEN_NAME = "Send";
const TOKEN_SYMBOL = "SEND";

/// @dev Lockbox address is pre-calculated
export const SEND_LOCKBOX_ADDRESS =
  "0xc476bB9142440FA46DB94aC3351a27F2F1036364";

/// @dev SendV0 address on Base chain
export const SEND_V0 = "0x7cEfbe54c37a35dCdaD29b86373ca8353a2F4680";

/// @dev Make sure we are using deployed that pre-calculated the lockbox address
export const EOA_DEPLOYER = "0x647eb43401e13e995D89Cf26cD87e68890EE3f89";

const SendTokenModule = buildModule("SendTokenModule", (m) => {
  const sendToken = m.contract(
    "SendToken",
    [TOKEN_NAME, TOKEN_SYMBOL, SEND_LOCKBOX_ADDRESS],
    {
      from: EOA_DEPLOYER,
    }
  );

  const sendLockbox = m.contract("SendLockbox", [SEND_V0, sendToken], {
    from: EOA_DEPLOYER,
  });

  return { sendToken, sendLockbox };
});

export default SendTokenModule;
