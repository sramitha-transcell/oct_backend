// @ts-nocheck
import jwt from 'jsonwebtoken';

const getJwtSecret = () =>
  process.env.JWT_SECRET ||
  "yNVrBBM+oAOWOEcXPFjJuvXXpUq/4XR1KuSGX/i+slF+oE/geu2uW25PXjfWS9pwjmTry3WXn7q0DH7I+vNSjw==1111";

class JsonWebToken {
  sign(token: { exp: string; payload: any }): Promise<string> {
    return new Promise((resolve, reject) => {
        const options = { expiresIn: token.exp };
      jwt.sign(token.payload, getJwtSecret(), options, (err:any, encodedToken:any) => {
        if (err) {
          reject(err);
        } else {
          resolve(encodedToken!);
        }
      });
    });
  }

  verify(jwtToken: any): Promise<any> {
    return new Promise((resolve, reject) => {
      jwt.verify(jwtToken, getJwtSecret(), (err: any, decoded: any) => {
        if (err) {
          resolve(false);
        } else {
          resolve(decoded!);
        }
      });
    });
  }

  async checkExpiry(jwtToken: any): Promise<boolean> {
    const decodedToken = jwt.decode(jwtToken, { complete: true }) as { payload: any } | null;
    if (!decodedToken?.payload?.exp) {
      return true;
    }
    const expirationTime = decodedToken.payload.exp;
    const currentTime = Math.floor(Date.now() / 1000);
    return currentTime > expirationTime;
  }
}

export { JsonWebToken };
