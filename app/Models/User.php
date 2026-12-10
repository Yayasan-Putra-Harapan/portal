<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $sso_sub
 * @property string $name
 * @property string|null $username
 * @property string $email
 * @property string|null $role
 * @property array<int, string>|null $roles
 * @property int|null $unit_id
 * @property bool $is_aktif
 * @property Carbon|null $email_verified_at
 * @property string|null $password
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'sso_sub', 'name', 'username', 'email', 'role', 'roles', 'unit_id',
    'is_aktif', 'sso_attributes', 'last_sso_sync_at', 'password',
])]
#[Hidden(['password', 'remember_token', 'sso_attributes'])]
class User extends Authenticatable
{
    /**
     * Identity is fully delegated to the yayasan SSO. The portal stores no
     * password, passkey, or second factor of its own, and every account is
     * trusted as soon as the SSO vouches for it.
     *
     * @use HasFactory<UserFactory>
     */
    use HasFactory, Notifiable;

    /**
     * Roles from Master Data that may access the admin panel.
     */
    public const ADMIN_ROLES = ['superadmin', 'admin'];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'roles' => 'array',
            'sso_attributes' => 'array',
            'is_aktif' => 'boolean',
            'last_sso_sync_at' => 'datetime',
        ];
    }

    public function isAdmin(): bool
    {
        if (in_array($this->role, self::ADMIN_ROLES, true)) {
            return true;
        }

        return (bool) array_intersect($this->roles ?? [], self::ADMIN_ROLES);
    }
}
