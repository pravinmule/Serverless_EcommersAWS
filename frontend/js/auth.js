
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand
} from "https://esm.sh/@aws-sdk/client-cognito-identity-provider";

const client = new CognitoIdentityProviderClient({
  region: "ap-south-1"
});

const CLIENT_ID = "3r5qudlc25p960t6n4f53795qj";

const message = document.getElementById("message");

// Registration
const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
      await client.send(new SignUpCommand({
        ClientId: CLIENT_ID,
        Username: email,
        Password: password,
        UserAttributes: [
          { Name: "email", Value: email }
        ]
      }));

      sessionStorage.setItem("pendingEmail", email);
      window.location.href = "confirm.html";
    } catch (error) {
      message.textContent = error.message;
    }
  });
}

// Email confirmation
const confirmForm = document.getElementById("confirmForm");

if (confirmForm) {
  const emailInput = document.getElementById("email");
  emailInput.value = sessionStorage.getItem("pendingEmail") || "";

  confirmForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value;
    const code = document.getElementById("code").value;

    try {
      await client.send(new ConfirmSignUpCommand({
        ClientId: CLIENT_ID,
        Username: email,
        ConfirmationCode: code
      }));

      sessionStorage.removeItem("pendingEmail");
      message.textContent = "Email verified! You can now log in.";
    } catch (error) {
      message.textContent = error.message;
    }
  });
}

// Login
const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
      const result = await client.send(new InitiateAuthCommand({
        AuthFlow: "USER_PASSWORD_AUTH",
        ClientId: CLIENT_ID,
        AuthParameters: {
          USERNAME: email,
          PASSWORD: password
        }
      }));

      const tokens = result.AuthenticationResult;

      localStorage.setItem("idToken", tokens.IdToken);
      localStorage.setItem("accessToken", tokens.AccessToken);

      window.location.href = "index.html";
    } catch (error) {
      message.textContent = error.message;
    }
  });
}
