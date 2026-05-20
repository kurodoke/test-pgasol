using Dapper;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using test_pgasol.Server.Data;
using test_pgasol.Server.Models;
using test_pgasol.Server.Models.DTOs;

namespace test_pgasol.Server.Services
{
    public interface IAuthService
    {
        Task<LoginResponse?> LoginAsync(LoginRequest request);
    }

    public class AuthService : IAuthService
    {
        private readonly IDatabaseContext _db;
        private readonly IConfiguration _config;

        public AuthService(IDatabaseContext db, IConfiguration config)
        {
            _db = db;
            _config = config;
        }

        public async Task<LoginResponse?> LoginAsync(LoginRequest request)
        {
            const string sql = "SELECT user_id AS UserId, username AS Username, password_hash AS PasswordHash, role AS Role FROM users WHERE username = @Username LIMIT 1";

            using var conn = _db.CreateConnection();
            var user = await conn.QueryFirstOrDefaultAsync<User>(sql, new { request.Username });

            if (user == null) return null;

            bool valid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
            if (!valid) return null;

            var token = GenerateJwt(user);
            return new LoginResponse
            {
                Token = token,
                Role = user.Role,
                Username = user.Username
            };
        }

        private string GenerateJwt(User user)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
                new Claim(ClaimTypes.Name,           user.Username),
                new Claim(ClaimTypes.Role,           user.Role)
            };

            var token = new JwtSecurityToken(
                issuer:   _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims:   claims,
                expires:  DateTime.UtcNow.AddMinutes(double.Parse(_config["Jwt:ExpiryMinutes"]!)),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
