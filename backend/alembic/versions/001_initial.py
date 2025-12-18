"""Initial migration

Revision ID: 001
Revises: 
Create Date: 2024-01-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '001'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create users table
    op.create_table(
        'users',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('email', sa.String(255), unique=True, nullable=False),
        sa.Column('name', sa.String(255), nullable=True),
        sa.Column('picture', sa.Text(), nullable=True),
        sa.Column('auth_provider', sa.String(50), default='google'),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
    )
    op.create_index('ix_users_email', 'users', ['email'])

    # Create subscriptions table
    op.create_table(
        'subscriptions',
        sa.Column('user_id', sa.String(36), sa.ForeignKey('users.id'), primary_key=True),
        sa.Column('stripe_customer_id', sa.String(255), nullable=True),
        sa.Column('stripe_subscription_id', sa.String(255), nullable=True),
        sa.Column('plan', sa.String(50), nullable=True),
        sa.Column('status', sa.String(50), default='inactive'),
        sa.Column('current_period_end', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
    )
    op.create_index('ix_subscriptions_stripe_customer_id', 'subscriptions', ['stripe_customer_id'])
    op.create_index('ix_subscriptions_stripe_subscription_id', 'subscriptions', ['stripe_subscription_id'])

    # Create transformations table
    op.create_table(
        'transformations',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('user_id', sa.String(36), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('input_text', sa.Text(), nullable=False),
        sa.Column('canonical_text', sa.Text(), nullable=False),
        sa.Column('inferred_json', sa.Text(), nullable=True),
        sa.Column('selected_json', sa.Text(), nullable=True),
        sa.Column('outputs_json', sa.Text(), nullable=True),
        sa.Column('input_language', sa.String(20), nullable=True),
        sa.Column('output_language', sa.String(20), nullable=True),
        sa.Column('input_hash', sa.String(64), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.Column('deleted_at', sa.DateTime(), nullable=True),
    )
    op.create_index('ix_transformations_user_id', 'transformations', ['user_id'])
    op.create_index('ix_transformations_created_at', 'transformations', ['created_at'])
    op.create_index('ix_transformations_input_hash', 'transformations', ['input_hash'])
    op.create_index('ix_transformations_user_created', 'transformations', ['user_id', 'created_at'])


def downgrade() -> None:
    op.drop_table('transformations')
    op.drop_table('subscriptions')
    op.drop_table('users')

