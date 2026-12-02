"""create assignments

Revision ID: a8c4e2f91d03
Revises: 511cb5b050af
Create Date: 2026-12-02 11:03:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a8c4e2f91d03'
down_revision: Union[str, Sequence[str], None] = '511cb5b050af'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'assignments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('teacher_id', sa.Integer(), nullable=False),
        sa.Column('class_id', sa.Integer(), nullable=False),
        sa.Column('group_id', sa.Integer(), nullable=True),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('instructions', sa.Text(), nullable=False),
        sa.Column('due_date', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['teacher_id'], ['users.id']),
        sa.ForeignKeyConstraint(['class_id'], ['classes.id']),
        sa.ForeignKeyConstraint(['group_id'], ['groups.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_assignments_teacher_id', 'assignments', ['teacher_id'], unique=False)
    op.create_index('ix_assignments_class_id', 'assignments', ['class_id'], unique=False)
    op.create_index('ix_assignments_group_id', 'assignments', ['group_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('ix_assignments_group_id', table_name='assignments')
    op.drop_index('ix_assignments_class_id', table_name='assignments')
    op.drop_index('ix_assignments_teacher_id', table_name='assignments')
    op.drop_table('assignments')
