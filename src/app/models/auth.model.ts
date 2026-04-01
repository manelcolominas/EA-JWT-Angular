export interface LoginRequest {
    email: string;
    password: string;
}

export interface SignupRequest {
    name: string;
    email: string;
    password: string;
    organization: string;
}

export interface AuthUser {
    _id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
    organization: string;
}

export interface LoginResponse {
    message: string;
    accessToken: string;
    usuario: AuthUser;
}

export interface SignupResponse {
    user: AuthUser;
    accessToken: string;
}

export interface RefreshResponse {
    accessToken: string;
}